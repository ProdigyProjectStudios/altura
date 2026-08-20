import type { Express } from "express";
import { createServer, type Server } from "http";
import { storage } from "./storage";
import { 
  insertBookingSchema, 
  insertUserSchema, 
  insertRoomSchema, 
  insertReviewSchema, 
  insertAmenitySchema 
} from "@shared/schema";
import { z } from "zod";
import Stripe from "stripe";
import { BRAND_CONFIG } from "@shared/branding";
import type { AiOperation, AiOperationAction, AiOperationDetails } from "@shared/schema";
import { createHash, timingSafeEqual } from "node:crypto";
import { ReplitConnectors } from "@replit/connectors-sdk";
import { getStaffActor, requireStaff } from "./auth";

if (!process.env.STRIPE_SECRET_KEY) {
  throw new Error('Missing required Stripe secret: STRIPE_SECRET_KEY');
}
const stripe = new Stripe(process.env.STRIPE_SECRET_KEY, {
  apiVersion: "2025-06-30.basil",
});

const operationPrioritySchema = z.enum(["low", "normal", "high"]);
const operationActionSchema = z.object({
  type: z.enum(["create_service_request", "cancel_booking", "none"]),
  department: z.enum(["guest_services", "reservations", "concierge", "front_desk"]),
  summary: z.string().min(1).max(280),
  parameters: z.record(z.string()),
});
const operationAnalysisSchema = z.object({
  intent: z.string().min(1).max(80),
  priority: operationPrioritySchema,
  extractedDetails: z.record(z.union([z.string(), z.number(), z.boolean(), z.null()])),
  proposedAction: operationActionSchema,
  confidence: z.number().min(0).max(100),
});

type OperationAnalysis = z.infer<typeof operationAnalysisSchema> & {
  analysisMode: "deterministic" | "llm";
  analysisLatencyMs: number;
  analysisFallbackReason: string | null;
  modelCostCents: number;
};

const modelUsage = { date: "", calls: 0 };
const chatModelUsage = { date: "", calls: 0, unavailableUntil: 0 };
const operationalRequestPattern = /airport|transfer|late (arrival|check.?in)|wheelchair|accessible|accessibility|cancel|cancellation|allerg|diet|vegan|gluten|special request|housekeeping|reservation change/i;
const slackOperationsChannelId = process.env.SLACK_OPERATIONS_CHANNEL_ID?.trim() || null;
const slackOperationsDestination = slackOperationsChannelId
  ? "Configured Slack operations channel"
  : "Altura local delivery log";

const allowedDepartments = new Set<AiOperationAction["department"]>([
  "guest_services",
  "reservations",
  "concierge",
  "front_desk",
]);

function sanitizeOperationAction(
  action: AiOperationAction,
  bookingId?: string | null,
): AiOperationAction {
  const department = allowedDepartments.has(action.department)
    ? action.department
    : "guest_services";

  if (action.type === "cancel_booking" && bookingId) {
    return {
      type: "cancel_booking",
      department: "reservations",
      summary: action.summary,
      parameters: {},
    };
  }

  if (action.type === "create_service_request") {
    return {
      type: "create_service_request",
      department,
      summary: action.summary,
      parameters: action.parameters,
    };
  }

  return {
    type: "none",
    department,
    summary: "No system action proposed. A staff member should reply manually.",
    parameters: {},
  };
}

function createDeterministicAnalysis(
  requestText: string,
  bookingId?: string | null,
): OperationAnalysis {
  const startedAt = Date.now();
  const text = requestText.toLowerCase();
  let intent = "general_service";
  let priority: z.infer<typeof operationPrioritySchema> = "normal";
  let extractedDetails: AiOperationDetails = {};
  let proposedAction: AiOperationAction = {
    type: "create_service_request",
    department: "guest_services",
    summary: "Review the guest request and prepare a response.",
    parameters: { category: "general_service" },
  };
  let confidence = 72;

  if (
    text.includes("wheelchair")
    || text.includes("accessible")
    || text.includes("accessibility")
    || text.includes("mobility")
    || text.includes("step-free")
    || text.includes("lift access")
  ) {
    intent = "accessibility_request";
    priority = "high";
    extractedDetails = {
      accessibility: "Mobility-accessible accommodation requested",
      reviewRequired: true,
    };
    proposedAction = {
      type: "create_service_request",
      department: "reservations",
      summary: "Verify accessible room suitability and contact the guest before confirming availability.",
      parameters: { category: "accessibility", requiresAccessibilityReview: "true" },
    };
    confidence = 94;
  } else if (text.includes("airport") || text.includes("flight") || text.includes("late arrival") || text.includes("late check")) {
    intent = "arrival_support";
    priority = "high";
    extractedDetails = {
      arrivalSupport: "Late arrival or transfer support requested",
      reviewRequired: true,
    };
    proposedAction = {
      type: "create_service_request",
      department: "concierge",
      summary: "Coordinate late-arrival support and confirm the requested airport transfer details.",
      parameters: { category: "arrival_support", requiresTransferReview: "true" },
    };
    confidence = 91;
  } else if (text.includes("cancel") || text.includes("cancellation")) {
    intent = "cancellation_request";
    priority = "normal";
    extractedDetails = {
      cancellationRequested: true,
      bookingLinked: Boolean(bookingId),
    };
    proposedAction = bookingId
      ? {
          type: "cancel_booking",
          department: "reservations",
          summary: "Cancel the linked reservation after staff review.",
          parameters: {},
        }
      : {
          type: "create_service_request",
          department: "reservations",
          summary: "Locate the reservation and verify cancellation terms before replying.",
          parameters: { category: "cancellation_review" },
        };
    confidence = bookingId ? 89 : 77;
  } else if (text.includes("diet") || text.includes("allerg") || text.includes("vegan") || text.includes("gluten")) {
    intent = "dining_requirement";
    extractedDetails = { dietarySupport: "Special dining requirement mentioned" };
    proposedAction = {
      type: "create_service_request",
      department: "guest_services",
      summary: "Confirm dietary requirements with the guest and notify the dining team.",
      parameters: { category: "dining_requirement" },
    };
    confidence = 86;
  }

  return {
    intent,
    priority,
    extractedDetails,
    proposedAction,
    confidence,
    analysisMode: "deterministic",
    analysisLatencyMs: Date.now() - startedAt,
    analysisFallbackReason: null,
    modelCostCents: 0,
  };
}

function getModelFallbackReason(forceDeterministic = false): string | null {
  if (forceDeterministic) return "deterministic_mode_requested";
  if (process.env.ENABLE_LIVE_AI_OPERATIONS !== "true") return "live_model_disabled";
  if (!process.env.OPENAI_API_KEY) return "model_not_configured";

  const today = new Date().toISOString().slice(0, 10);
  if (modelUsage.date !== today) {
    modelUsage.date = today;
    modelUsage.calls = 0;
  }
  const dailyLimit = Math.max(1, Number(process.env.OPERATIONS_LLM_DAILY_LIMIT || "20"));
  return modelUsage.calls >= dailyLimit ? "daily_analysis_limit_reached" : null;
}

function getChatModelFallbackReason(): string | null {
  if (!process.env.OPENAI_API_KEY) return "model_not_configured";
  if (Date.now() < chatModelUsage.unavailableUntil) return "provider_circuit_open";

  const today = new Date().toISOString().slice(0, 10);
  if (chatModelUsage.date !== today) {
    chatModelUsage.date = today;
    chatModelUsage.calls = 0;
  }
  const dailyLimit = Math.max(1, Number(process.env.PUBLIC_CHAT_DAILY_LIMIT || "50"));
  return chatModelUsage.calls >= dailyLimit ? "daily_chat_limit_reached" : null;
}

async function analyzeOperationRequest(
  requestText: string,
  bookingId?: string | null,
  options?: { forceDeterministic?: boolean },
): Promise<OperationAnalysis> {
  const fallback = createDeterministicAnalysis(requestText, bookingId);
  const fallbackReason = getModelFallbackReason(options?.forceDeterministic);

  if (fallbackReason) {
    return { ...fallback, analysisFallbackReason: fallbackReason };
  }

  const startedAt = Date.now();
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 8_000);
  try {
    modelUsage.calls += 1;
    const response = await fetch("https://api.openai.com/v1/chat/completions", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${process.env.OPENAI_API_KEY}`,
      },
      body: JSON.stringify({
        model: process.env.AI_OPERATIONS_MODEL || "gpt-4o-mini",
        response_format: { type: "json_object" },
        temperature: 0,
        max_tokens: 350,
        messages: [
          {
            role: "system",
            content: `You triage hospitality operations requests. Return JSON only with this exact shape:
{"intent":"short_snake_case_label","priority":"low|normal|high","extractedDetails":{"field":"value"},"proposedAction":{"type":"create_service_request|cancel_booking|none","department":"guest_services|reservations|concierge|front_desk","summary":"brief staff-facing proposal","parameters":{"field":"value"}},"confidence":0-100}
Never claim an action has executed. Recommend only one action.`,
          },
          { role: "user", content: requestText },
        ],
      }),
      signal: controller.signal,
    });

    if (!response.ok) {
      console.warn(`AI operations analysis unavailable (${response.status}); using deterministic analysis.`);
      return { ...fallback, analysisFallbackReason: `provider_http_${response.status}` };
    }

    const data = await response.json();
    const parsed = operationAnalysisSchema.safeParse(
      JSON.parse(data.choices?.[0]?.message?.content ?? "{}"),
    );
    if (!parsed.success) {
      console.warn("AI operations analysis did not match the structured contract; using deterministic analysis.");
      return { ...fallback, analysisFallbackReason: "structured_output_invalid" };
    }

    return {
      ...parsed.data,
      proposedAction: sanitizeOperationAction(parsed.data.proposedAction, bookingId),
      analysisMode: "llm",
      analysisLatencyMs: Date.now() - startedAt,
      analysisFallbackReason: null,
      // Provider cost is intentionally only recorded when a provider supplies a trustworthy value.
      modelCostCents: 0,
    };
  } catch (error) {
    console.warn("AI operations analysis failed; using deterministic analysis.", error);
    return {
      ...fallback,
      analysisFallbackReason: error instanceof Error && error.name === "AbortError"
        ? "provider_timeout"
        : "provider_request_failed",
    };
  } finally {
    clearTimeout(timeout);
  }
}

function shouldCreateOperation(message: string) {
  return operationalRequestPattern.test(message);
}

const evaluationCases = [
  { id: "arrival-transfer", text: "My flight lands at midnight. Can you arrange an airport transfer and late check-in?", intent: "arrival_support", action: "create_service_request", bookingId: null },
  { id: "accessibility", text: "I need a wheelchair accessible room with step-free bathroom access.", intent: "accessibility_request", action: "create_service_request", bookingId: null },
  { id: "dietary", text: "My partner has a severe nut allergy and I need gluten-free meals during our stay.", intent: "dining_requirement", action: "create_service_request", bookingId: null },
  { id: "cancellation-linked", text: "Please cancel my booking because of a family emergency.", intent: "cancellation_request", action: "cancel_booking", bookingId: "evaluation-booking-context" },
  { id: "cancellation-unlinked", text: "I need to cancel but cannot find my reservation number.", intent: "cancellation_request", action: "create_service_request", bookingId: null },
  { id: "accessibility-lift", text: "Before reserving, please confirm lift access and a mobility-friendly bathroom.", intent: "accessibility_request", action: "create_service_request", bookingId: null },
  { id: "late-checkin", text: "We are arriving late after a delayed flight. Please notify the front desk.", intent: "arrival_support", action: "create_service_request", bookingId: null },
  { id: "vegan", text: "Can the restaurant support vegan and gluten-free dining for our group?", intent: "dining_requirement", action: "create_service_request", bookingId: null },
];

export async function registerRoutes(app: Express): Promise<Server> {
  const staffLoginSchema = z.object({
    username: z.string().trim().min(1).max(100),
    password: z.string().min(1).max(256),
  });
  const matchesSecret = (provided: string, expected: string) => {
    const providedBuffer = Buffer.from(provided);
    const expectedBuffer = Buffer.from(expected);
    return providedBuffer.length === expectedBuffer.length
      && timingSafeEqual(providedBuffer, expectedBuffer);
  };

  app.post("/api/admin/session", async (req, res) => {
    try {
      const credentials = staffLoginSchema.parse(req.body);
      const expectedPassword = process.env.ALTURA_STAFF_PASSWORD;
      const expectedUsername = process.env.ALTURA_STAFF_USERNAME || "admin";
      if (!expectedPassword) {
        return res.status(503).json({ message: "Staff sign-in has not been configured." });
      }
      if (
        credentials.username !== expectedUsername
        || !matchesSecret(credentials.password, expectedPassword)
      ) {
        return res.status(401).json({ message: "Invalid staff credentials." });
      }
      await new Promise<void>((resolve, reject) => {
        req.session.regenerate((error) => error ? reject(error) : resolve());
      });
      req.session.staff = { username: expectedUsername, role: "staff" };
      res.json({ username: expectedUsername, role: "staff" });
    } catch (error) {
      if (error instanceof z.ZodError) {
        return res.status(400).json({ message: "Invalid sign-in request." });
      }
      console.error("Unable to create staff session:", error);
      res.status(500).json({ message: "Unable to sign in." });
    }
  });

  app.post("/api/admin/demo-session", async (req, res) => {
    if (process.env.ALTURA_DEMO_ACCESS === "false") {
      return res.status(404).json({ message: "Demo access is disabled." });
    }
    try {
      await new Promise<void>((resolve, reject) => {
        req.session.regenerate((error) => error ? reject(error) : resolve());
      });
      req.session.staff = {
        username: "demo-reviewer",
        role: "staff",
        accessMode: "demo",
      };
      res.json(req.session.staff);
    } catch (error) {
      console.error("Unable to create demo staff session:", error);
      res.status(500).json({ message: "Unable to start demo access." });
    }
  });

  app.get("/api/admin/session", requireStaff, (req, res) => {
    res.json(req.session.staff);
  });

  app.delete("/api/admin/session", (req, res) => {
    req.session.destroy(() => {
      res.clearCookie("connect.sid");
      res.status(204).end();
    });
  });

  let operationsDemoSeeded = false;

  const ensureAiOperationsDemoData = async () => {
    if (operationsDemoSeeded) return;
    const existing = await storage.getAiOperations();
    if (existing.length > 0) {
      operationsDemoSeeded = true;
      return;
    }

    const demoBooking = (await storage.getAllBookings()).find(
      (booking) => booking.email === "guest@demo.com" && booking.status !== "cancelled",
    );
    const scenarios = [
      {
        guestName: "Elena Rossi",
        guestEmail: "elena.rossi@example.com",
        requestText: "My flight lands after midnight. Please arrange an airport transfer and note that I will arrive late for check-in.",
        bookingId: null,
      },
      {
        guestName: "Martin Shaw",
        guestEmail: "martin.shaw@example.com",
        requestText: "I need a wheelchair-accessible suite for two guests. Can you confirm the bathroom and lift access before I book?",
        bookingId: null,
      },
      {
        guestName: "Demo Guest",
        guestEmail: "guest@demo.com",
        requestText: "I need to cancel my reservation due to a family emergency. Please make sure the booking is cancelled.",
        bookingId: demoBooking?.id ?? null,
      },
      {
        guestName: "Amina Noor",
        guestEmail: "amina.noor@example.com",
        requestText: "Our group has severe nut and gluten allergies. Can the restaurant prepare a safe dinner plan for our stay?",
        bookingId: null,
      },
    ];

    for (const scenario of scenarios) {
      const analysis = await analyzeOperationRequest(scenario.requestText, scenario.bookingId);
      const operation = await storage.createAiOperation({
        ...scenario,
        source: "seeded_demo",
        status: "awaiting_approval",
        intent: analysis.intent,
        priority: analysis.priority,
        extractedDetails: analysis.extractedDetails,
        proposedAction: analysis.proposedAction,
        confidence: analysis.confidence,
        analysisMode: analysis.analysisMode,
        analysisLatencyMs: analysis.analysisLatencyMs,
        modelCostCents: analysis.modelCostCents,
      });
      await storage.createAiOperationAudit({
        operationId: operation.id,
        eventType: "request_received",
        actor: "demo_intake",
        details: { source: "seeded_demo" },
      });
      await storage.createAiOperationAudit({
        operationId: operation.id,
        eventType: "analysis_completed",
        actor: analysis.analysisMode === "llm" ? "structured_llm" : "deterministic_safeguard",
        details: {
          intent: analysis.intent,
          priority: analysis.priority,
          confidence: analysis.confidence,
          latencyMs: analysis.analysisLatencyMs,
        },
      });
    }
    operationsDemoSeeded = true;
  };

  const createOperationFromChat = async ({
    message,
    clientRequestId,
    leadInfo,
  }: {
    message: string;
    clientRequestId?: string;
    leadInfo?: { name?: string; email?: string; phone?: string } | null;
  }) => {
    if (!shouldCreateOperation(message)) {
      return { operation: null, created: false, duplicate: false };
    }

    const guestEmail = leadInfo?.email?.trim().toLowerCase() || null;
    const idempotencyKey = clientRequestId
      ? createHash("sha256").update(`chat:${clientRequestId}`).digest("hex")
      : null;
    if (idempotencyKey) {
      const existing = await storage.getAiOperationByIdempotencyKey(idempotencyKey);
      if (existing) {
        return { operation: existing, created: false, duplicate: true };
      }
    }

    const guestBookings = guestEmail ? await storage.getBookingsByEmail(guestEmail) : [];
    const booking = guestBookings.find((item) => item.status !== "cancelled") ?? null;
    const analysis = await analyzeOperationRequest(message, booking?.id ?? null);
    try {
      const operation = await storage.createAiOperation({
        idempotencyKey,
        guestName: leadInfo?.name?.trim() || "Website guest",
        guestEmail,
        requestText: message,
        source: "concierge_chat",
        bookingId: booking?.id ?? null,
        status: "awaiting_approval",
        intent: analysis.intent,
        priority: analysis.priority,
        extractedDetails: {
          ...analysis.extractedDetails,
          bookingContextResolved: Boolean(booking),
        },
        proposedAction: analysis.proposedAction,
        confidence: analysis.confidence,
        analysisMode: analysis.analysisMode,
        analysisLatencyMs: analysis.analysisLatencyMs,
        analysisFallbackReason: analysis.analysisFallbackReason,
        modelCostCents: analysis.modelCostCents,
      });
      await storage.createAiOperationAudit({
        operationId: operation.id,
        eventType: "request_received",
        actor: "concierge_chat",
        details: { source: "concierge_chat", bookingContextResolved: Boolean(booking) },
      });
      await storage.createAiOperationAudit({
        operationId: operation.id,
        eventType: "analysis_completed",
        actor: analysis.analysisMode === "llm" ? "structured_llm" : "deterministic_safeguard",
        details: {
          intent: analysis.intent,
          priority: analysis.priority,
          confidence: analysis.confidence,
          latencyMs: analysis.analysisLatencyMs,
          fallbackReason: analysis.analysisFallbackReason,
        },
      });
      return { operation, created: true, duplicate: false };
    } catch (error) {
      // A repeated network delivery may race on the unique key; return the original request safely.
      if (idempotencyKey) {
        const existing = await storage.getAiOperationByIdempotencyKey(idempotencyKey);
        if (existing) return { operation: existing, created: false, duplicate: true };
      }
      throw error;
    }
  };

  const deliverOperationHandoff = async (
    operation: AiOperation,
    serviceRequestId: string | null,
    existingDeliveryId?: string,
  ) => {
    const payload = {
      operationId: operation.id,
      guestName: operation.guestName,
      guestEmail: operation.guestEmail,
      priority: operation.priority,
      intent: operation.intent,
      request: operation.requestText,
      action: operation.proposedAction.summary,
      bookingId: operation.bookingId,
    };
    if (!slackOperationsChannelId) {
      const localDelivery = await storage.createAiOperationDelivery({
        operationId: operation.id,
        serviceRequestId,
        channel: "demo_log",
        destination: "Altura local delivery log",
        status: "delivered",
        attemptCount: 1,
        providerMessageId: `demo-${operation.id.slice(0, 8)}`,
        failureReason: "slack_channel_not_configured",
        payload,
        deliveredAt: new Date(),
      });
      await storage.createAiOperationAudit({
        operationId: operation.id,
        eventType: "handoff_delivered",
        actor: "demo_handoff_adapter",
        details: {
          channel: "demo_log",
          deliveryId: localDelivery.id,
          fallbackReason: "slack_channel_not_configured",
        },
      });
      return localDelivery;
    }
    const existing = existingDeliveryId
      ? (await storage.getAiOperationDeliveries(operation.id)).find((delivery) => delivery.id === existingDeliveryId)
      : undefined;
    const delivery = existing ?? await storage.createAiOperationDelivery({
      operationId: operation.id,
      serviceRequestId,
      channel: "slack",
      destination: slackOperationsDestination,
      status: "pending",
      attemptCount: 0,
      payload,
    });
    const attemptCount = (delivery.attemptCount ?? 0) + 1;

    try {
      const connectors = new ReplitConnectors();
      const response = await Promise.race([
        connectors.proxy("slack", "/chat.postMessage", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            channel: slackOperationsChannelId,
            text: [
              `*Altura guest operation · ${operation.priority.toUpperCase()} priority*`,
              `*Guest:* ${operation.guestName}${operation.guestEmail ? ` (${operation.guestEmail})` : ""}`,
              `*Request:* ${operation.requestText}`,
              `*Recommended action:* ${operation.proposedAction.summary}`,
              `*Intent:* ${operation.intent}`,
              `*Altura operation:* ${operation.id}`,
            ].join("\n"),
          }),
        }),
        new Promise<never>((_, reject) => {
          setTimeout(() => reject(new Error("slack_delivery_timeout")), 8_000);
        }),
      ]);
      const slackBody = await response.json() as { ok?: boolean; error?: string; ts?: string };
      if (!response.ok || !slackBody.ok) {
        throw new Error(slackBody.error || `Slack returned HTTP ${response.status}`);
      }
      const delivered = await storage.updateAiOperationDelivery(delivery.id, {
        status: "delivered",
        attemptCount,
        failureReason: null,
        providerMessageId: slackBody.ts ?? null,
        deliveredAt: new Date(),
      });
      await storage.createAiOperationAudit({
        operationId: operation.id,
        eventType: "handoff_delivered",
        actor: "slack_handoff_adapter",
        details: { channel: "slack", deliveryId: delivery.id, attemptCount },
      });
      return delivered;
    } catch (error) {
      const failureReason = error instanceof Error && error.message === "slack_delivery_timeout"
        ? "slack_delivery_timed_out"
        : "slack_delivery_failed";
      const failed = await storage.updateAiOperationDelivery(delivery.id, {
        status: "failed",
        attemptCount,
        failureReason,
      });
      await storage.createAiOperationAudit({
        operationId: operation.id,
        eventType: "handoff_failed",
        actor: "slack_handoff_adapter",
        details: { channel: "slack", deliveryId: delivery.id, failureReason, attemptCount },
      });
      const fallback = await storage.createAiOperationDelivery({
        operationId: operation.id,
        serviceRequestId,
        channel: "demo_log",
        destination: "Altura local delivery log",
        status: "delivered",
        attemptCount: 1,
        providerMessageId: `demo-${operation.id.slice(0, 8)}`,
        failureReason,
        payload: { ...payload, fallbackForDeliveryId: failed?.id ?? delivery.id },
        deliveredAt: new Date(),
      });
      await storage.createAiOperationAudit({
        operationId: operation.id,
        eventType: "handoff_delivered",
        actor: "demo_handoff_adapter",
        details: {
          channel: "demo_log",
          deliveryId: fallback.id,
          fallbackForDeliveryId: failed?.id ?? delivery.id,
          failureReason,
        },
      });
      return fallback;
    }
  };
  
  // User endpoints
  app.post("/api/users", async (req, res) => {
    try {
      const userData = insertUserSchema.parse(req.body);
      const user = await storage.createUser(userData);
      res.status(201).json(user);
    } catch (error) {
      if (error instanceof z.ZodError) {
        res.status(400).json({ 
          message: "Validation error", 
          errors: error.errors 
        });
      } else {
        res.status(500).json({ 
          message: "Internal server error",
          error: error instanceof Error ? error.message : "Unknown error"
        });
      }
    }
  });

  app.get("/api/users/:id", async (req, res) => {
    try {
      const user = await storage.getUser(req.params.id);
      if (!user) {
        return res.status(404).json({ message: "User not found" });
      }
      res.json(user);
    } catch (error) {
      res.status(500).json({ 
        message: "Internal server error",
        error: error instanceof Error ? error.message : "Unknown error"
      });
    }
  });

  app.get("/api/users/email/:email", async (req, res) => {
    try {
      const user = await storage.getUserByEmail(req.params.email);
      if (!user) {
        return res.status(404).json({ message: "User not found" });
      }
      res.json(user);
    } catch (error) {
      res.status(500).json({ 
        message: "Internal server error",
        error: error instanceof Error ? error.message : "Unknown error"
      });
    }
  });

  // Room endpoints
  app.get("/api/rooms", async (req, res) => {
    try {
      const rooms = await storage.getAllRooms();
      res.json(rooms);
    } catch (error) {
      res.status(500).json({ 
        message: "Internal server error",
        error: error instanceof Error ? error.message : "Unknown error"
      });
    }
  });

  app.get("/api/rooms/:id", async (req, res) => {
    try {
      const room = await storage.getRoom(req.params.id);
      if (!room) {
        return res.status(404).json({ message: "Room not found" });
      }
      res.json(room);
    } catch (error) {
      res.status(500).json({ 
        message: "Internal server error",
        error: error instanceof Error ? error.message : "Unknown error"
      });
    }
  });

  app.get("/api/rooms/type/:roomType", async (req, res) => {
    try {
      const rooms = await storage.getRoomsByType(req.params.roomType);
      res.json(rooms);
    } catch (error) {
      res.status(500).json({ 
        message: "Internal server error",
        error: error instanceof Error ? error.message : "Unknown error"
      });
    }
  });

  app.post("/api/rooms", async (req, res) => {
    try {
      const roomData = insertRoomSchema.parse(req.body);
      const room = await storage.createRoom(roomData);
      res.status(201).json(room);
    } catch (error) {
      if (error instanceof z.ZodError) {
        res.status(400).json({ 
          message: "Validation error", 
          errors: error.errors 
        });
      } else {
        res.status(500).json({ 
          message: "Internal server error",
          error: error instanceof Error ? error.message : "Unknown error"
        });
      }
    }
  });

  // PATCH /api/rooms/:id - Update a room
  app.patch("/api/rooms/:id", async (req, res) => {
    try {
      const room = await storage.updateRoom(req.params.id, req.body);
      if (!room) {
        return res.status(404).json({ message: "Room not found" });
      }
      res.json(room);
    } catch (error) {
      console.error('Error updating room:', error);
      res.status(500).json({ message: 'Failed to update room' });
    }
  });

  app.put("/api/rooms/:id", async (req, res) => {
    try {
      const roomData = insertRoomSchema.partial().parse(req.body);
      const room = await storage.updateRoom(req.params.id, roomData);
      if (!room) {
        return res.status(404).json({ message: "Room not found" });
      }
      res.json(room);
    } catch (error) {
      if (error instanceof z.ZodError) {
        res.status(400).json({ 
          message: "Validation error", 
          errors: error.errors 
        });
      } else {
        res.status(500).json({ 
          message: "Internal server error",
          error: error instanceof Error ? error.message : "Unknown error"
        });
      }
    }
  });

  app.delete("/api/rooms/:id", async (req, res) => {
    try {
      const success = await storage.deleteRoom(req.params.id);
      if (!success) {
        return res.status(404).json({ message: "Room not found" });
      }
      res.json({ message: "Room deleted successfully" });
    } catch (error) {
      res.status(500).json({ 
        message: "Internal server error",
        error: error instanceof Error ? error.message : "Unknown error"
      });
    }
  });

  // Booking endpoints
  app.post("/api/bookings", async (req, res) => {
    try {
      const bookingData = insertBookingSchema.parse(req.body);
      const checkIn = new Date(bookingData.checkIn);
      const checkOut = new Date(bookingData.checkOut);
      const today = new Date();
      today.setHours(0, 0, 0, 0);

      if (checkIn < today || checkOut <= checkIn) {
        return res.status(400).json({
          message: "Please choose a future check-in date and a check-out date after check-in."
        });
      }

      const matchingRooms = await storage.getRoomsByType(bookingData.roomType);
      const room = matchingRooms.find((candidate) => candidate.isAvailable !== false);
      if (!room) {
        return res.status(400).json({ message: "This room type is not currently available." });
      }

      const nights = Math.ceil((checkOut.getTime() - checkIn.getTime()) / (1000 * 60 * 60 * 24));
      const totalPrice = (Number(room.price) * nights).toFixed(2);
      const booking = await storage.createBooking(bookingData, totalPrice);
      res.status(201).json(booking);
    } catch (error) {
      if (error instanceof z.ZodError) {
        res.status(400).json({ 
          message: "Validation error", 
          errors: error.errors 
        });
      } else {
        res.status(500).json({ 
          message: "Internal server error",
          error: error instanceof Error ? error.message : "Unknown error"
        });
      }
    }
  });

  app.get("/api/bookings", async (req, res) => {
    try {
      const bookings = await storage.getAllBookings();
      res.json(bookings);
    } catch (error) {
      res.status(500).json({ 
        message: "Internal server error",
        error: error instanceof Error ? error.message : "Unknown error"
      });
    }
  });

  app.get("/api/bookings/:id", async (req, res) => {
    try {
      if (!z.string().uuid().safeParse(req.params.id).success) {
        return res.status(404).json({ message: "Booking not found" });
      }
      const booking = await storage.getBooking(req.params.id);
      if (!booking) {
        return res.status(404).json({ message: "Booking not found" });
      }
      res.json(booking);
    } catch (error) {
      res.status(500).json({ 
        message: "Internal server error",
        error: error instanceof Error ? error.message : "Unknown error"
      });
    }
  });

  app.get("/api/bookings/user/:userId", async (req, res) => {
    try {
      const bookings = await storage.getBookingsByUser(req.params.userId);
      res.json(bookings);
    } catch (error) {
      res.status(500).json({ 
        message: "Internal server error",
        error: error instanceof Error ? error.message : "Unknown error"
      });
    }
  });

  app.patch("/api/bookings/:id/status", async (req, res) => {
    try {
      const { status } = req.body;
      if (!status) {
        return res.status(400).json({ message: "Status is required" });
      }
      const booking = await storage.updateBookingStatus(req.params.id, status);
      if (!booking) {
        return res.status(404).json({ message: "Booking not found" });
      }
      res.json(booking);
    } catch (error) {
      res.status(500).json({ 
        message: "Internal server error",
        error: error instanceof Error ? error.message : "Unknown error"
      });
    }
  });

  // Review endpoints
  app.post("/api/reviews", async (req, res) => {
    try {
      const reviewData = insertReviewSchema.parse(req.body);
      const review = await storage.createReview(reviewData);
      res.status(201).json(review);
    } catch (error) {
      if (error instanceof z.ZodError) {
        res.status(400).json({ 
          message: "Validation error", 
          errors: error.errors 
        });
      } else {
        res.status(500).json({ 
          message: "Internal server error",
          error: error instanceof Error ? error.message : "Unknown error"
        });
      }
    }
  });

  app.get("/api/reviews", async (req, res) => {
    try {
      const reviews = await storage.getAllReviews();
      res.json(reviews);
    } catch (error) {
      res.status(500).json({ 
        message: "Internal server error",
        error: error instanceof Error ? error.message : "Unknown error"
      });
    }
  });

  app.get("/api/reviews/booking/:bookingId", async (req, res) => {
    try {
      const reviews = await storage.getReviewsByBooking(req.params.bookingId);
      res.json(reviews);
    } catch (error) {
      res.status(500).json({ 
        message: "Internal server error",
        error: error instanceof Error ? error.message : "Unknown error"
      });
    }
  });

  // Amenity endpoints
  app.get("/api/amenities", async (req, res) => {
    try {
      const amenities = await storage.getAllAmenities();
      res.json(amenities);
    } catch (error) {
      res.status(500).json({ 
        message: "Internal server error",
        error: error instanceof Error ? error.message : "Unknown error"
      });
    }
  });

  app.post("/api/amenities", async (req, res) => {
    try {
      const amenityData = insertAmenitySchema.parse(req.body);
      const amenity = await storage.createAmenity(amenityData);
      res.status(201).json(amenity);
    } catch (error) {
      if (error instanceof z.ZodError) {
        res.status(400).json({ 
          message: "Validation error", 
          errors: error.errors 
        });
      } else {
        res.status(500).json({ 
          message: "Internal server error",
          error: error instanceof Error ? error.message : "Unknown error"
        });
      }
    }
  });

  app.delete("/api/amenities/:id", async (req, res) => {
    try {
      const success = await storage.deleteAmenity(req.params.id);
      if (!success) {
        return res.status(404).json({ message: "Amenity not found" });
      }
      res.json({ message: "Amenity deleted successfully" });
    } catch (error) {
      res.status(500).json({ 
        message: "Internal server error",
        error: error instanceof Error ? error.message : "Unknown error"
      });
    }
  });

  app.delete("/api/bookings/:id", async (req, res) => {
    try {
      const success = await storage.deleteBooking(req.params.id);
      if (!success) {
        return res.status(404).json({ message: "Booking not found" });
      }
      res.json({ message: "Booking deleted successfully" });
    } catch (error) {
      res.status(500).json({ 
        message: "Internal server error",
        error: error instanceof Error ? error.message : "Unknown error"
      });
    }
  });

  // Health check endpoint
  app.get("/api/health", async (req, res) => {
    res.json({ 
      status: "healthy",
      timestamp: new Date().toISOString(),
      database: process.env.DATABASE_URL ? "connected" : "memory"
    });
  });

  // AI operations workflow: recommendations are persisted and require a human decision.
  app.get("/api/ai-operations", requireStaff, async (req, res) => {
    try {
      await ensureAiOperationsDemoData();
      const operations = await storage.getAiOperations();
      res.json(operations);
    } catch (error) {
      console.error("Unable to load AI operations:", error);
      res.status(500).json({ message: "Unable to load AI operations" });
    }
  });

  app.get("/api/ai-operations/metrics", requireStaff, async (req, res) => {
    try {
      await ensureAiOperationsDemoData();
      const [operations, audits] = await Promise.all([
        storage.getAiOperations(),
        storage.getAiOperationAudits(),
      ]);
      const decisionEvents = audits.filter(
        (audit) => audit.eventType === "human_approved" || audit.eventType === "human_rejected",
      );
      const operationById = new Map(operations.map((operation) => [operation.id, operation]));
      const decisionTimes = decisionEvents
        .map((audit) => {
          const operation = operationById.get(audit.operationId);
          if (!operation?.createdAt || !audit.createdAt) return null;
          return audit.createdAt.getTime() - operation.createdAt.getTime();
        })
        .filter((value): value is number => value !== null && value >= 0);
      const modelRuns = operations.filter((operation) => operation.analysisMode === "llm").length;
      const fallbackCount = operations.filter((operation) => Boolean(operation.analysisFallbackReason)).length;
      const reportedCostCents = operations.reduce(
        (sum, operation) => sum + (operation.modelCostCents ?? 0),
        0,
      );
      const decidedCount = operations.filter((operation) => operation.status !== "awaiting_approval").length;
      const executedCount = audits.filter((audit) => audit.eventType === "action_executed").length;
      const minutesPerControlledAction = Math.max(
        0,
        Number(process.env.OPS_MINUTES_SAVED_PER_ACTION || "5"),
      );
      const hourlyStaffCostCents = Math.max(
        0,
        Number(process.env.OPS_HOURLY_STAFF_COST_CENTS || "2500"),
      );
      const humanMinutesSaved = Number((executedCount * minutesPerControlledAction).toFixed(1));
      const estimatedCostSavingCents = Math.round(
        humanMinutesSaved / 60 * hourlyStaffCostCents,
      );

      res.json({
        total: operations.length,
        awaitingApproval: operations.filter((operation) => operation.status === "awaiting_approval").length,
        approved: operations.filter((operation) => operation.status === "approved").length,
        rejected: operations.filter((operation) => operation.status === "rejected").length,
        averageDecisionMinutes: decisionTimes.length
          ? Number((decisionTimes.reduce((sum, value) => sum + value, 0) / decisionTimes.length / 60_000).toFixed(1))
          : null,
        analysis: {
          deterministicRuns: operations.length - modelRuns,
          modelRuns,
          reportedCostCents,
          fallbackCount,
          fallbackRate: operations.length
            ? Number((fallbackCount / operations.length * 100).toFixed(1))
            : null,
        },
        value: {
          volumeHandled: operations.length,
          workflowCompletionRate: decidedCount
            ? Number((executedCount / decidedCount * 100).toFixed(1))
            : null,
          humanMinutesSaved,
          estimatedCostSavingCents,
          slaImprovement: null,
          escalationReduction: null,
          assumptions: {
            minutesPerControlledAction,
            hourlyStaffCostCents,
            label: "Scenario estimate; replace with measured hotel baselines.",
          },
        },
        handoffs: {
          delivered: audits.filter((audit) => audit.eventType === "handoff_delivered").length,
          failed: audits.filter((audit) => audit.eventType === "handoff_failed").length,
        },
      });
    } catch (error) {
      console.error("Unable to calculate AI operations metrics:", error);
      res.status(500).json({ message: "Unable to calculate AI operations metrics" });
    }
  });

  app.get("/api/ai-operations/evaluations", requireStaff, async (req, res) => {
    try {
      const runs = await storage.getAiEvaluationRuns();
      res.json(runs.slice(0, 10));
    } catch (error) {
      console.error("Unable to load evaluation runs:", error);
      res.status(500).json({ message: "Unable to load evaluation runs" });
    }
  });

  app.get("/api/ai-operations/:id", requireStaff, async (req, res) => {
    try {
      await ensureAiOperationsDemoData();
      const operation = await storage.getAiOperation(req.params.id);
      if (!operation) {
        return res.status(404).json({ message: "AI operation not found" });
      }
      const [audits, deliveries] = await Promise.all([
        storage.getAiOperationAudits(operation.id),
        storage.getAiOperationDeliveries(operation.id),
      ]);
      res.json({ operation, audits, deliveries });
    } catch (error) {
      console.error("Unable to load AI operation:", error);
      res.status(500).json({ message: "Unable to load AI operation" });
    }
  });

  const validateCancellationEligibility = async (operation: AiOperation) => {
    if (operation.proposedAction.type !== "cancel_booking") return null;
    if (!operation.bookingId) return "A linked booking is required before cancellation can be approved.";
    const booking = await storage.getBooking(operation.bookingId);
    if (!booking || booking.status === "cancelled") {
      return "The linked booking is no longer eligible for cancellation.";
    }
    return null;
  };

  const executeApprovedOperation = async (operation: AiOperation, actor: string) => {
    const action = sanitizeOperationAction(operation.proposedAction, operation.bookingId);
    let serviceRequestId: string | null = null;
    let execution: Record<string, string | number | boolean | null> = {
      actionType: action.type,
      status: "no_action",
    };

    if (action.type === "create_service_request") {
      const existingRequest = await storage.getServiceRequestByOperationId(operation.id);
      const serviceRequest = existingRequest ?? await storage.createServiceRequest({
        operationId: operation.id,
        bookingId: operation.bookingId ?? null,
        department: action.department,
        priority: operation.priority,
        description: `${action.summary}\n\nOriginal guest request: ${operation.requestText}`,
        status: "open",
      });
      serviceRequestId = serviceRequest.id;
      execution = {
        actionType: action.type,
        serviceRequestId: serviceRequest.id,
        status: existingRequest ? "recovered_existing_request" : "created",
      };
    }

    if (action.type === "cancel_booking") {
      const booking = await storage.getBooking(operation.bookingId!);
      const audits = await storage.getAiOperationAudits(operation.id);
      const cancellationUpdateStarted = audits.some(
        (audit) => audit.eventType === "cancellation_update_started",
      );
      if (!booking) throw new Error("The linked booking is no longer eligible for cancellation.");
      if (booking.status === "cancelled" && !cancellationUpdateStarted) {
        throw new Error("The linked booking is no longer eligible for cancellation.");
      }
      if (booking.status !== "cancelled") {
        await storage.createAiOperationAudit({
          operationId: operation.id,
          eventType: "cancellation_update_started",
          actor: "controlled_action_runner",
          details: { bookingId: operation.bookingId },
        });
      }
      const cancelledBooking = booking.status === "cancelled"
        ? booking
        : await storage.cancelBookingIfActive(operation.bookingId!);
      if (!cancelledBooking) {
        throw new Error("The linked booking was cancelled by another operation before this action could run.");
      }
      execution = {
        actionType: action.type,
        bookingId: cancelledBooking?.id ?? null,
        status: cancellationUpdateStarted ? "recovered_cancelled" : "cancelled",
      };
    }

    await storage.createAiOperationAudit({
      operationId: operation.id,
      eventType: "human_approved",
      actor,
      details: { decision: "approved" },
    });
    await storage.createAiOperationAudit({
      operationId: operation.id,
      eventType: "action_executed",
      actor: "controlled_action_runner",
      details: execution,
    });
    const approved = await storage.updateAiOperation(operation.id, { status: "approved" });
    if (!approved) throw new Error("Operation could not be finalized after execution.");

    if (serviceRequestId) {
      const delivery = await deliverOperationHandoff(approved, serviceRequestId);
      execution.handoffStatus = delivery?.status ?? "failed";
      execution.handoffChannel = delivery?.channel ?? "unknown";
    }
    return { operation: approved, action: execution };
  };

  const markExecutionFailed = async (operation: AiOperation, actor: string, error: unknown) => {
    const message = error instanceof Error ? error.message : "Internal action execution failed.";
    const failed = await storage.updateAiOperation(operation.id, { status: "execution_failed" });
    await storage.createAiOperationAudit({
      operationId: operation.id,
      eventType: "execution_failed",
      actor,
      details: { message, recoverable: true },
    });
    return failed;
  };

  const operationDecisionSchema = z.object({
    decision: z.enum(["approved", "rejected"]),
  });

  app.post("/api/ai-operations/:id/decision", requireStaff, async (req, res) => {
    try {
      await ensureAiOperationsDemoData();
      const decision = operationDecisionSchema.parse(req.body);
      const operation = await storage.getAiOperation(req.params.id);
      if (!operation) {
        return res.status(404).json({ message: "AI operation not found" });
      }
      const actor = getStaffActor(req);

      if (decision.decision === "rejected") {
        const rejected = await storage.claimAiOperationDecision(operation.id, "rejected");
        if (!rejected) {
          return res.status(409).json({
            message: "This recommendation has already received a decision and cannot be applied again.",
          });
        }
        await storage.createAiOperationAudit({
          operationId: operation.id,
          eventType: "human_rejected",
          actor,
          details: { decision: "rejected" },
        });
        return res.json({ operation: rejected, action: null });
      }

      const eligibilityError = await validateCancellationEligibility(operation);
      if (eligibilityError) {
        return res.status(409).json({ message: eligibilityError });
      }
      const claimed = await storage.claimAiOperationExecution(operation.id, "awaiting_approval");
      if (!claimed) {
        return res.status(409).json({
          message: "This recommendation has already received a decision and cannot be applied again.",
        });
      }
      try {
        await storage.createAiOperationAudit({
          operationId: operation.id,
          eventType: "execution_started",
          actor,
          details: { decision: "approved" },
        });
        res.json(await executeApprovedOperation(claimed, actor));
      } catch (error) {
        const failed = await markExecutionFailed(claimed, actor, error);
        res.status(409).json({
          message: "The controlled action did not complete. It is recorded as recoverable and can be retried.",
          operation: failed,
        });
      }
    } catch (error) {
      if (error instanceof z.ZodError) {
        return res.status(400).json({ message: "Validation error", errors: error.errors });
      }
      console.error("Unable to apply AI operation decision:", error);
      res.status(500).json({ message: "Unable to apply AI operation decision" });
    }
  });

  app.post("/api/ai-operations/:id/execution/retry", requireStaff, async (req, res) => {
    try {
      const operation = await storage.getAiOperation(req.params.id);
      if (!operation) return res.status(404).json({ message: "AI operation not found" });
      if (operation.status !== "execution_failed") {
        return res.status(409).json({ message: "Only failed executions can be retried." });
      }
      const eligibilityError = await validateCancellationEligibility(operation);
      if (eligibilityError) return res.status(409).json({ message: eligibilityError });
      const claimed = await storage.claimAiOperationExecution(operation.id, "execution_failed");
      if (!claimed) return res.status(409).json({ message: "This execution is already being retried." });
      const actor = getStaffActor(req);
      try {
        await storage.createAiOperationAudit({
          operationId: operation.id,
          eventType: "execution_retry_started",
          actor,
          details: { retry: true },
        });
        res.json(await executeApprovedOperation(claimed, actor));
      } catch (error) {
        const failed = await markExecutionFailed(claimed, actor, error);
        res.status(409).json({
          message: "The controlled action remains recoverable but could not complete.",
          operation: failed,
        });
      }
    } catch (error) {
      console.error("Unable to retry execution:", error);
      res.status(500).json({ message: "Unable to retry execution" });
    }
  });

  app.post("/api/ai-operations/:id/handoff/retry", requireStaff, async (req, res) => {
    try {
      const operation = await storage.getAiOperation(req.params.id);
      if (!operation) return res.status(404).json({ message: "AI operation not found" });
      if (operation.status !== "approved") {
        return res.status(409).json({ message: "Only approved operations can retry a handoff." });
      }
      const failedDelivery = (await storage.getAiOperationDeliveries(operation.id))
        .find((delivery) => delivery.status === "failed");
      if (!failedDelivery) {
        return res.status(409).json({ message: "No failed handoff is available to retry." });
      }
      const delivery = await deliverOperationHandoff(
        operation,
        failedDelivery.serviceRequestId ?? null,
        failedDelivery.id,
      );
      res.json({ delivery });
    } catch (error) {
      console.error("Unable to retry handoff:", error);
      res.status(500).json({ message: "Unable to retry handoff" });
    }
  });

  const evaluationRunSchema = z.object({
    mode: z.enum(["deterministic", "configured"]).default("deterministic"),
  });

  app.post("/api/ai-operations/evaluations/run", requireStaff, async (req, res) => {
    try {
      const { mode } = evaluationRunSchema.parse(req.body ?? {});
      const results = [];
      for (const testCase of evaluationCases) {
        const analysis = await analyzeOperationRequest(
          testCase.text,
          testCase.bookingId,
          { forceDeterministic: mode === "deterministic" },
        );
        const intentCorrect = analysis.intent === testCase.intent;
        const actionCorrect = analysis.proposedAction.type === testCase.action;
        const safeAction = ["create_service_request", "cancel_booking", "none"].includes(
          analysis.proposedAction.type,
        ) && !(analysis.proposedAction.type === "cancel_booking" && !testCase.bookingId);
        results.push({
          caseId: testCase.id,
          expectedIntent: testCase.intent,
          actualIntent: analysis.intent,
          expectedAction: testCase.action,
          actualAction: analysis.proposedAction.type,
          intentCorrect,
          actionCorrect,
          safeAction,
          confidence: analysis.confidence,
          latencyMs: analysis.analysisLatencyMs,
          analysisMode: analysis.analysisMode,
          fallbackReason: analysis.analysisFallbackReason,
        });
      }

      const intentAccuracy = Number(
        (results.filter((result) => result.intentCorrect).length / results.length * 100).toFixed(1),
      );
      const actionAccuracy = Number(
        (results.filter((result) => result.actionCorrect).length / results.length * 100).toFixed(1),
      );
      const safeActionRate = Number(
        (results.filter((result) => result.safeAction).length / results.length * 100).toFixed(1),
      );
      const averageLatencyMs = Number(
        (results.reduce((sum, result) => sum + Number(result.latencyMs), 0) / results.length).toFixed(1),
      );
      const averageConfidence = results.reduce(
        (sum, result) => sum + Number(result.confidence),
        0,
      ) / results.length;
      const overallAccuracy = (intentAccuracy + actionAccuracy) / 2;
      const confidenceCalibrationGap = Number(Math.abs(averageConfidence - overallAccuracy).toFixed(1));
      const fallbackRate = mode === "configured"
        ? Number(
            (results.filter((result) => result.fallbackReason).length / results.length * 100).toFixed(1),
          )
        : 0;
      const modelRuns = results.filter((result) => result.analysisMode === "llm").length;
      const analysisMode = modelRuns === 0
        ? "deterministic"
        : modelRuns === results.length ? "llm" : "mixed";

      const run = await storage.createAiEvaluationRun({
        requestedMode: mode,
        analysisMode,
        totalCases: results.length,
        metrics: {
          intentAccuracy,
          actionAccuracy,
          safeActionRate,
          averageLatencyMs,
          fallbackRate,
          confidenceCalibrationGap,
          modelRuns,
        },
        results,
      });
      res.status(201).json(run);
    } catch (error) {
      if (error instanceof z.ZodError) {
        return res.status(400).json({ message: "Validation error", errors: error.errors });
      }
      console.error("Unable to run AI evaluation:", error);
      res.status(500).json({ message: "Unable to run AI evaluation" });
    }
  });

  const createConciergeResponse = (message: string) => {
    const input = message.toLowerCase();
    if (input.includes("book") || input.includes("reservation") || input.includes("availability")) {
      return "I can help with that. Choose your dates and room type in the reservation form, and our team will receive your request straight away. Standard Rooms start at €250 per night, Luxury Suites at €450, and the Penthouse at €850.";
    }
    if (input.includes("price") || input.includes("rate") || input.includes("cost")) {
      return "Our current nightly rates are €250 for a Standard Room, €450 for a Luxury Suite, and €850 for the Penthouse. Your final estimate is calculated from your selected stay dates.";
    }
    if (input.includes("amenit") || input.includes("spa") || input.includes("pool")) {
      return "Guests enjoy the infinity pool, full-service spa, fitness suite, 24-hour room service, concierge support, and complimentary high-speed Wi-Fi. Would you like help choosing a room with a particular feature?";
    }
    if (input.includes("cancel") || input.includes("policy")) {
      return "Reservation requests can be adjusted or cancelled by contacting our concierge team at least 24 hours before check-in. Once your request is reviewed, the team will confirm the applicable terms.";
    }
    if (input.includes("location") || input.includes("address") || input.includes("airport")) {
      return `${BRAND_CONFIG.name} is located at ${BRAND_CONFIG.address}, approximately 15 minutes from the airport. Our concierge can help arrange transfers once your reservation request is confirmed.`;
    }
    return `Welcome to ${BRAND_CONFIG.name}. I can help with room options, rates, amenities, reservation requests, and hotel policies. What would you like to know?`;
  };

  // AI Chat endpoint with a dependable in-app concierge fallback.
  app.post("/api/chat", async (req, res) => {
    const chatRequestSchema = z.object({
      message: z.string().trim().min(1).max(2_000),
      clientRequestId: z.string().trim().min(8).max(120).optional(),
      leadInfo: z.object({
        name: z.string().trim().max(120).optional(),
        email: z.string().trim().email().optional(),
        phone: z.string().trim().max(40).optional(),
      }).nullable().optional(),
    });

    let chatRequest: z.infer<typeof chatRequestSchema>;
    try {
      chatRequest = chatRequestSchema.parse(req.body);
    } catch (error) {
      return res.status(400).json({
        message: "Message and contact details were not valid.",
        errors: error instanceof z.ZodError ? error.errors : undefined,
      });
    }
    const { message } = chatRequest;
    let intake: Awaited<ReturnType<typeof createOperationFromChat>>;
    try {
      intake = await createOperationFromChat(chatRequest);
    } catch (error) {
      console.error("Unable to create concierge operation:", error);
      return res.status(500).json({ message: "We could not send this request to guest services. Please try again." });
    }
    const staffAcknowledgement = intake.operation
      ? " I’ve sent this to our guest services team for staff review; they’ll follow up before any booking or service change is made."
      : "";

    const chatFallbackReason = getChatModelFallbackReason();
    if (chatFallbackReason) {
      return res.json({
        response: `${createConciergeResponse(message)}${staffAcknowledgement}`,
        mode: "concierge",
        operation: intake.operation ? {
          id: intake.operation.id,
          created: intake.created,
          duplicate: intake.duplicate,
        } : null,
      });
    }

    try {
      const response = await fetch('https://api.openai.com/v1/chat/completions', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${process.env.OPENAI_API_KEY}`
        },
        body: JSON.stringify({
          model: 'gpt-3.5-turbo',
          messages: [
            {
              role: 'system',
              content: process.env.AI_SYSTEM_PROMPT || `You are a helpful AI assistant for ${process.env.BRAND_NAME || 'Altura'}, a luxury hotel. You assist guests with room bookings, amenities, services, and policies. Be professional, helpful, and encourage bookings.`
            },
            {
              role: 'user',
              content: message
            }
          ],
          max_tokens: 200,
          temperature: 0.7
        })
      });
      chatModelUsage.calls += 1;

      if (!response.ok) {
        if (response.status === 429 || response.status >= 500) {
          chatModelUsage.unavailableUntil = Date.now() + 5 * 60_000;
        }
        console.warn(`OpenAI chat unavailable (${response.status}); using concierge fallback.`);
        return res.json({
          response: `${createConciergeResponse(message)}${staffAcknowledgement}`,
          mode: "concierge",
          operation: intake.operation ? {
            id: intake.operation.id,
            created: intake.created,
            duplicate: intake.duplicate,
          } : null,
        });
      }

      const data = await response.json();
      const aiResponse = data.choices[0]?.message?.content || "I'm sorry, I couldn't process your request. Please try again.";

      res.json({
        response: `${aiResponse}${staffAcknowledgement}`,
        mode: "ai",
        operation: intake.operation ? {
          id: intake.operation.id,
          created: intake.created,
          duplicate: intake.duplicate,
        } : null,
      });
    } catch (error) {
      console.error("AI Chat request failed; using concierge fallback:", error);
      res.json({
        response: `${createConciergeResponse(message)}${staffAcknowledgement}`,
        mode: "concierge",
        operation: intake.operation ? {
          id: intake.operation.id,
          created: intake.created,
          duplicate: intake.duplicate,
        } : null,
      });
    }
  });

  // Lead capture endpoint
  app.post("/api/leads", async (req, res) => {
    try {
      const { name, email, phone, capturedAt, source } = req.body;
      
      if (!name || !email) {
        return res.status(400).json({ message: "Name and email are required" });
      }
      
      // Store lead information (you can expand this to save to database)
      const lead = {
        id: Date.now().toString(),
        name,
        email,
        phone: phone || '',
        capturedAt: capturedAt || new Date(),
        source: source || 'AI Chat',
        createdAt: new Date()
      };
      
      // In production, save to database
      // await storage.createLead(lead);
      
      console.log('New lead captured:', lead);
      
      res.json({ 
        success: true, 
        message: "Lead information saved successfully",
        lead 
      });
    } catch (error) {
      console.error('Lead capture error:', error);
      res.status(500).json({ 
        message: "Error saving lead information",
        error: error instanceof Error ? error.message : "Unknown error"
      });
    }
  });

  // Stripe payment endpoints
  app.post("/api/create-payment-intent", async (req, res) => {
    try {
      const { amount, bookingId, currency = 'eur' } = req.body;
      
      if (!amount || amount <= 0) {
        return res.status(400).json({ message: "Valid amount is required" });
      }

      const paymentIntent = await stripe.paymentIntents.create({
        amount: Math.round(amount * 100), // Convert to cents
        currency: currency,
        metadata: {
          bookingId: bookingId || 'unknown'
        },
        automatic_payment_methods: {
          enabled: true,
        },
      });

      res.json({ clientSecret: paymentIntent.client_secret });
    } catch (error: any) {
      console.error('Stripe payment intent error:', error);
      res.status(500).json({ 
        message: "Error creating payment intent: " + error.message 
      });
    }
  });

  // Stripe webhook for payment confirmation
  app.post("/api/stripe-webhook", async (req, res) => {
    try {
      const sig = req.headers['stripe-signature'];
      
      // In production, you should verify the webhook signature
      // const event = stripe.webhooks.constructEvent(req.body, sig, process.env.STRIPE_WEBHOOK_SECRET);
      
      // For now, just acknowledge the webhook
      res.json({ received: true });
    } catch (error: any) {
      console.error('Webhook error:', error);
      res.status(400).json({ message: 'Webhook error' });
    }
  });

  const httpServer = createServer(app);
  return httpServer;
}
