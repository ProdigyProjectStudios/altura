CREATE EXTENSION IF NOT EXISTS "pgcrypto";

CREATE TABLE IF NOT EXISTS "ai_operations" (
  "id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
  "idempotency_key" varchar(100),
  "guest_name" text NOT NULL,
  "guest_email" text,
  "request_text" text NOT NULL,
  "source" text DEFAULT 'guest_message' NOT NULL,
  "booking_id" uuid REFERENCES "bookings"("id"),
  "status" text DEFAULT 'awaiting_approval' NOT NULL,
  "intent" text NOT NULL,
  "priority" text NOT NULL,
  "extracted_details" jsonb DEFAULT '{}'::jsonb NOT NULL,
  "proposed_action" jsonb NOT NULL,
  "confidence" integer NOT NULL,
  "analysis_mode" text DEFAULT 'deterministic' NOT NULL,
  "analysis_latency_ms" integer DEFAULT 0 NOT NULL,
  "analysis_fallback_reason" text,
  "model_cost_cents" integer DEFAULT 0 NOT NULL,
  "created_at" timestamp DEFAULT now(),
  "updated_at" timestamp DEFAULT now(),
  CONSTRAINT "ai_operations_idempotency_key_unique" UNIQUE("idempotency_key")
);

ALTER TABLE "ai_operations" ADD COLUMN IF NOT EXISTS "idempotency_key" varchar(100);
ALTER TABLE "ai_operations" ADD COLUMN IF NOT EXISTS "source" text DEFAULT 'guest_message' NOT NULL;
ALTER TABLE "ai_operations" ADD COLUMN IF NOT EXISTS "analysis_mode" text DEFAULT 'deterministic' NOT NULL;
ALTER TABLE "ai_operations" ADD COLUMN IF NOT EXISTS "analysis_latency_ms" integer DEFAULT 0 NOT NULL;
ALTER TABLE "ai_operations" ADD COLUMN IF NOT EXISTS "analysis_fallback_reason" text;
ALTER TABLE "ai_operations" ADD COLUMN IF NOT EXISTS "model_cost_cents" integer DEFAULT 0 NOT NULL;
CREATE UNIQUE INDEX IF NOT EXISTS "ai_operations_idempotency_key_unique" ON "ai_operations" ("idempotency_key");

CREATE TABLE IF NOT EXISTS "ai_operation_audits" (
  "id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
  "operation_id" uuid NOT NULL REFERENCES "ai_operations"("id"),
  "event_type" text NOT NULL,
  "actor" text NOT NULL,
  "details" jsonb DEFAULT '{}'::jsonb NOT NULL,
  "created_at" timestamp DEFAULT now()
);

CREATE TABLE IF NOT EXISTS "service_requests" (
  "id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
  "operation_id" uuid REFERENCES "ai_operations"("id"),
  "booking_id" uuid REFERENCES "bookings"("id"),
  "department" text NOT NULL,
  "priority" text NOT NULL,
  "description" text NOT NULL,
  "status" text DEFAULT 'open' NOT NULL,
  "created_at" timestamp DEFAULT now(),
  "updated_at" timestamp DEFAULT now()
);

CREATE TABLE IF NOT EXISTS "ai_operation_deliveries" (
  "id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
  "operation_id" uuid NOT NULL REFERENCES "ai_operations"("id"),
  "service_request_id" uuid REFERENCES "service_requests"("id"),
  "channel" text NOT NULL,
  "destination" text NOT NULL,
  "status" text DEFAULT 'pending' NOT NULL,
  "attempt_count" integer DEFAULT 0 NOT NULL,
  "provider_message_id" text,
  "failure_reason" text,
  "payload" jsonb DEFAULT '{}'::jsonb NOT NULL,
  "delivered_at" timestamp,
  "created_at" timestamp DEFAULT now(),
  "updated_at" timestamp DEFAULT now()
);

CREATE TABLE IF NOT EXISTS "ai_evaluation_runs" (
  "id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
  "requested_mode" text NOT NULL,
  "analysis_mode" text NOT NULL,
  "total_cases" integer NOT NULL,
  "metrics" jsonb DEFAULT '{}'::jsonb NOT NULL,
  "results" jsonb DEFAULT '[]'::jsonb NOT NULL,
  "created_at" timestamp DEFAULT now()
);

CREATE INDEX IF NOT EXISTS "ai_operation_audits_operation_id_idx" ON "ai_operation_audits" ("operation_id");
CREATE INDEX IF NOT EXISTS "ai_operation_deliveries_operation_id_idx" ON "ai_operation_deliveries" ("operation_id");
CREATE INDEX IF NOT EXISTS "service_requests_operation_id_idx" ON "service_requests" ("operation_id");