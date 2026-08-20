import { pgTable, text, serial, integer, boolean, timestamp, uuid, varchar, decimal, jsonb } from "drizzle-orm/pg-core";
import { createInsertSchema, createSelectSchema } from "drizzle-zod";
import { z } from "zod";

// Users table for authentication
export const users = pgTable("users", {
  id: uuid("id").primaryKey().defaultRandom(),
  email: text("email").notNull().unique(),
  password: text("password").notNull(),
  firstName: text("first_name"),
  lastName: text("last_name"),
  phone: text("phone"),
  role: text("role").default("guest"),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

// Rooms table for hotel inventory
export const rooms = pgTable("rooms", {
  id: uuid("id").primaryKey().defaultRandom(),
  title: text("title").notNull(),
  description: text("description"),
  price: decimal("price", { precision: 10, scale: 2 }).notNull(),
  currency: text("currency").default("EUR"),
  bedType: text("bed_type"),
  size: text("size"),
  features: text("features").array(),
  amenities: text("amenities").array(),
  imageUrl: text("image_url"),
  isAvailable: boolean("is_available").default(true),
  maxOccupancy: integer("max_occupancy").default(2),
  roomType: text("room_type").notNull(),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

// Bookings table for reservations
export const bookings = pgTable("bookings", {
  id: uuid("id").primaryKey().defaultRandom(),
  userId: uuid("user_id").references(() => users.id),
  roomId: uuid("room_id").references(() => rooms.id),
  firstName: text("first_name").notNull(),
  lastName: text("last_name").notNull(),
  email: text("email").notNull(),
  phone: text("phone").notNull(),
  checkIn: timestamp("check_in").notNull(),
  checkOut: timestamp("check_out").notNull(),
  roomType: text("room_type").notNull(),
  specialRequests: text("special_requests"),
  totalPrice: decimal("total_price", { precision: 10, scale: 2 }),
  status: text("status").default("pending"), // pending, confirmed, cancelled, completed
  paymentStatus: text("payment_status").default("unpaid"), // unpaid, paid, refunded
  guestCount: integer("guest_count").default(1),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

// Reviews table for guest feedback
export const reviews = pgTable("reviews", {
  id: uuid("id").primaryKey().defaultRandom(),
  bookingId: uuid("booking_id").references(() => bookings.id),
  userId: uuid("user_id").references(() => users.id),
  rating: integer("rating").notNull(), // 1-5
  title: text("title"),
  comment: text("comment"),
  isVerified: boolean("is_verified").default(false),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

// Amenities table for hotel services
export const amenities = pgTable("amenities", {
  id: uuid("id").primaryKey().defaultRandom(),
  name: text("name").notNull(),
  description: text("description"),
  icon: text("icon"),
  category: text("category"),
  isIncluded: boolean("is_included").default(true),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

export type AiOperationDetails = Record<string, string | number | boolean | null>;

export type AiOperationAction = {
  type: "create_service_request" | "cancel_booking" | "none";
  department: "guest_services" | "reservations" | "concierge" | "front_desk";
  summary: string;
  parameters: Record<string, string>;
};

// AI-assisted requests always require an explicit staff decision before an action is executed.
export const aiOperations = pgTable("ai_operations", {
  id: uuid("id").primaryKey().defaultRandom(),
  idempotencyKey: varchar("idempotency_key", { length: 100 }).unique(),
  guestName: text("guest_name").notNull(),
  guestEmail: text("guest_email"),
  requestText: text("request_text").notNull(),
  source: text("source").notNull().default("guest_message"),
  bookingId: uuid("booking_id").references(() => bookings.id),
  status: text("status").notNull().default("awaiting_approval"), // awaiting_approval, approved, rejected
  intent: text("intent").notNull(),
  priority: text("priority").notNull(), // low, normal, high
  extractedDetails: jsonb("extracted_details").$type<AiOperationDetails>().notNull().default({}),
  proposedAction: jsonb("proposed_action").$type<AiOperationAction>().notNull(),
  confidence: integer("confidence").notNull(),
  analysisMode: text("analysis_mode").notNull().default("deterministic"),
  analysisLatencyMs: integer("analysis_latency_ms").notNull().default(0),
  analysisFallbackReason: text("analysis_fallback_reason"),
  modelCostCents: integer("model_cost_cents").notNull().default(0),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

export const aiOperationAudits = pgTable("ai_operation_audits", {
  id: uuid("id").primaryKey().defaultRandom(),
  operationId: uuid("operation_id").notNull().references(() => aiOperations.id),
  eventType: text("event_type").notNull(), // request_received, analysis_completed, human_approved, human_rejected, action_executed
  actor: text("actor").notNull(),
  details: jsonb("details").$type<Record<string, string | number | boolean | null>>().notNull().default({}),
  createdAt: timestamp("created_at").defaultNow(),
});

export const serviceRequests = pgTable("service_requests", {
  id: uuid("id").primaryKey().defaultRandom(),
  operationId: uuid("operation_id").references(() => aiOperations.id),
  bookingId: uuid("booking_id").references(() => bookings.id),
  department: text("department").notNull(),
  priority: text("priority").notNull(),
  description: text("description").notNull(),
  status: text("status").notNull().default("open"),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

export const aiOperationDeliveries = pgTable("ai_operation_deliveries", {
  id: uuid("id").primaryKey().defaultRandom(),
  operationId: uuid("operation_id").notNull().references(() => aiOperations.id),
  serviceRequestId: uuid("service_request_id").references(() => serviceRequests.id),
  channel: text("channel").notNull(), // slack, demo_log
  destination: text("destination").notNull(),
  status: text("status").notNull().default("pending"), // pending, delivered, failed, skipped
  attemptCount: integer("attempt_count").notNull().default(0),
  providerMessageId: text("provider_message_id"),
  failureReason: text("failure_reason"),
  payload: jsonb("payload").$type<Record<string, string | number | boolean | null>>().notNull().default({}),
  deliveredAt: timestamp("delivered_at"),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

export type AiEvaluationMetrics = Record<string, string | number | boolean | null>;
export type AiEvaluationResult = Record<string, string | number | boolean | null>;

export const aiEvaluationRuns = pgTable("ai_evaluation_runs", {
  id: uuid("id").primaryKey().defaultRandom(),
  requestedMode: text("requested_mode").notNull(), // deterministic, configured
  analysisMode: text("analysis_mode").notNull(), // deterministic, llm, mixed
  totalCases: integer("total_cases").notNull(),
  metrics: jsonb("metrics").$type<AiEvaluationMetrics>().notNull().default({}),
  results: jsonb("results").$type<AiEvaluationResult[]>().notNull().default([]),
  createdAt: timestamp("created_at").defaultNow(),
});

// Insert schemas
export const insertUserSchema = createInsertSchema(users).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

export const insertRoomSchema = createInsertSchema(rooms).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

export const insertBookingSchema = createInsertSchema(bookings).omit({
  id: true,
  userId: true,
  roomId: true,
  totalPrice: true,
  status: true,
  paymentStatus: true,
  createdAt: true,
  updatedAt: true,
}).extend({
  checkIn: z.string().transform((val) => new Date(val)),
  checkOut: z.string().transform((val) => new Date(val)),
});

export const insertReviewSchema = createInsertSchema(reviews).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
}).extend({
  userId: z.string().optional(),
  bookingId: z.string().optional(),
});

export const insertAmenitySchema = createInsertSchema(amenities).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

// Select schemas
export const selectUserSchema = createSelectSchema(users);
export const selectRoomSchema = createSelectSchema(rooms);
export const selectBookingSchema = createSelectSchema(bookings);
export const selectReviewSchema = createSelectSchema(reviews);
export const selectAmenitySchema = createSelectSchema(amenities);
export const selectAiOperationSchema = createSelectSchema(aiOperations);
export const selectAiOperationAuditSchema = createSelectSchema(aiOperationAudits);
export const selectServiceRequestSchema = createSelectSchema(serviceRequests);
export const selectAiOperationDeliverySchema = createSelectSchema(aiOperationDeliveries);
export const selectAiEvaluationRunSchema = createSelectSchema(aiEvaluationRuns);

// Types
export type InsertUser = z.infer<typeof insertUserSchema>;
export type User = typeof users.$inferSelect;
export type InsertRoom = z.infer<typeof insertRoomSchema>;
export type Room = typeof rooms.$inferSelect;
export type InsertBooking = z.infer<typeof insertBookingSchema>;
export type Booking = typeof bookings.$inferSelect;
export type InsertReview = z.infer<typeof insertReviewSchema>;
export type Review = typeof reviews.$inferSelect;
export type InsertAmenity = z.infer<typeof insertAmenitySchema>;
export type Amenity = typeof amenities.$inferSelect;
export type InsertAiOperation = typeof aiOperations.$inferInsert;
export type AiOperation = typeof aiOperations.$inferSelect;
export type InsertAiOperationAudit = typeof aiOperationAudits.$inferInsert;
export type AiOperationAudit = typeof aiOperationAudits.$inferSelect;
export type InsertServiceRequest = typeof serviceRequests.$inferInsert;
export type ServiceRequest = typeof serviceRequests.$inferSelect;
export type InsertAiOperationDelivery = typeof aiOperationDeliveries.$inferInsert;
export type AiOperationDelivery = typeof aiOperationDeliveries.$inferSelect;
export type InsertAiEvaluationRun = typeof aiEvaluationRuns.$inferInsert;
export type AiEvaluationRun = typeof aiEvaluationRuns.$inferSelect;
