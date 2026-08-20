# Altura architecture

This document describes the implementation currently present in the repository. It intentionally distinguishes production-oriented controls from demo/prototype boundaries.

## System topology

```mermaid
flowchart TB
  subgraph Browser
    Home[Home / booking / concierge]
    Admin[Admin command center]
    Guest[Guest dashboard and checkout screens]
  end

  subgraph Node[Express application]
    Session[express-session]
    Routes[REST routes]
    Policy[Deterministic operation policy]
    OptionalLLM[Optional OpenAI structured analysis]
    Store[Storage abstraction]
    Migrator[Drizzle migrator at startup]
  end

  subgraph Data[PostgreSQL when configured]
    AppData[(Application tables)]
    SessionData[(altura_staff_sessions)]
  end

  Stripe[Stripe API]
  Slack[Replit Slack connector]

  Home --> Routes
  Admin --> Session
  Admin --> Routes
  Guest --> Routes
  Routes --> Policy
  Policy -. optional .-> OptionalLLM
  Routes --> Store --> AppData
  Session --> SessionData
  Migrator --> AppData
  Routes --> Stripe
  Routes --> Slack
```

## Runtime and persistence

- `server/index.ts` checks `SESSION_SECRET`, requires `DATABASE_URL` in production, creates a PostgreSQL session store when a connection string exists, and runs `migrateDatabase()` before registering HTTP routes.
- `server/storage.ts` selects `DatabaseStorage` when `DATABASE_URL` exists and `MemStorage` otherwise. Memory mode is useful for local development but is not durable.
- `server/migrate.ts` runs checked-in SQL from `migrations/`; the operations migration creates the AI operations, audit, service request, delivery, and evaluation tables.

## Booking lifecycle

```mermaid
sequenceDiagram
  participant B as Browser
  participant R as POST /api/bookings
  participant S as Storage
  participant DB as PostgreSQL

  B->>B: Client Zod validates fields and date order
  B->>R: Booking form payload
  R->>R: Shared insert schema validates payload
  R->>R: Reject past check-in / invalid ordering
  R->>S: Find rooms by roomType
  S->>DB: Query room inventory
  DB-->>S: Matching rooms
  S-->>R: First isAvailable != false room
  R->>R: Calculate nights × room price
  R->>S: Persist booking, status=pending
  S->>DB: Insert booking
  DB-->>B: Booking record
```

### Availability boundary

The `rooms.is_available` flag gates booking type selection, but there is no room-night allocation table or date-overlap query. As a result, the application has **date validation but not inventory concurrency control**. A production booking service would need availability holds, a unique/reservations constraint or allocation transaction, capacity rules, expiry, cancellation policy enforcement, and calendar-aware rate/inventory modelling.

## Staff authentication

```mermaid
sequenceDiagram
  participant U as Staff/reviewer
  participant A as Admin login
  participant API as Express session routes
  participant PG as PostgreSQL session store

  alt Credential login
    U->>A: Username and password
    A->>API: POST /api/admin/session
    API->>API: Timing-safe password comparison
  else Portfolio demo
    U->>A: Enter Demo Workspace
    A->>API: POST /api/admin/demo-session
    API->>API: Check ALTURA_DEMO_ACCESS
  end
  API->>API: Regenerate session ID
  API->>PG: Persist signed session when DATABASE_URL exists
  API-->>A: staff role session
  A->>API: Protected operations endpoint
  API->>API: requireStaff middleware
```

`requireStaff` protects the AI operations queue, metrics, evaluations, details, decisions, and retries. The session actor is used in audit records. The public demo-session endpoint is intentional for portfolio review and should be disabled outside that context.

## AI operations state machine

```mermaid
stateDiagram-v2
  [*] --> awaiting_approval: qualifying concierge message
  awaiting_approval --> rejected: staff rejection
  awaiting_approval --> executing: atomic approval claim
  execution_failed --> executing: staff retry claim
  executing --> approved: controlled action + audits complete
  executing --> execution_failed: action/audit failure
  approved --> [*]
  rejected --> [*]
```

### Operation execution

```mermaid
flowchart TD
  Intake[Chat request] --> Dedupe{New idempotency key?}
  Dedupe -- no --> Existing[Return original operation]
  Dedupe -- yes --> Context[Resolve latest non-cancelled booking by email]
  Context --> Analyze[Deterministic policy\noptional OpenAI JSON analysis]
  Analyze --> Persist[Persist awaiting_approval + audits]
  Persist --> Review[Staff review]
  Review --> Reject[Rejected + audit]
  Review --> Claim[Compare-and-set claim to executing]
  Claim --> Action{Allowed action}
  Action --> Service[Create/reuse service request]
  Action --> Cancel[Conditional active-booking cancellation]
  Action --> None[Record no action]
  Service --> Handoff[Slack delivery with 8s bound]
  Handoff --> SlackOk[Delivered]
  Handoff --> Fallback[Failed provider attempt + local fallback]
  Cancel --> Finalize[Approved + audit]
  None --> Finalize
  SlackOk --> Finalize
  Fallback --> Finalize
  Action --> Failed[execution_failed + audit]
```

### Operation controls

| Concern | Implementation |
| --- | --- |
| Intake idempotency | SHA-256 hash of client request ID is persisted as a unique operation idempotency key. |
| Model safety | Structured output is Zod-validated; invalid/unavailable/disabled/rate-limited calls fall back to deterministic policy. |
| Human control | Only staff may read/decide/retry operations. No model path directly performs an action. |
| Action allowlist | `create_service_request`, `cancel_booking`, `none`; department values are sanitized. |
| Decision concurrency | Compare-and-set operation claims prevent duplicate approvals. |
| Cancellation concurrency | Conditional `cancelBookingIfActive` update permits only one successful booking cancellation. |
| Execution recovery | `execution_failed` operations can be retried by staff. |
| Provider failure | Slack attempts are bounded to eight seconds; failed attempts are retained before an audited local fallback is written. |

## Data relationships

```mermaid
erDiagram
  USERS ||--o{ BOOKINGS : may_own
  ROOMS ||--o{ BOOKINGS : may_be_referenced_by
  BOOKINGS ||--o{ REVIEWS : receives
  BOOKINGS ||--o{ AI_OPERATIONS : contextualizes
  AI_OPERATIONS ||--o{ AI_OPERATION_AUDITS : emits
  AI_OPERATIONS ||--o| SERVICE_REQUESTS : creates
  BOOKINGS ||--o{ SERVICE_REQUESTS : may_reference
  AI_OPERATIONS ||--o{ AI_OPERATION_DELIVERIES : routes
  SERVICE_REQUESTS ||--o{ AI_OPERATION_DELIVERIES : handed_off_as
```

`ai_evaluation_runs` stores result snapshots for the fixed operations evaluation dataset and is not attached to a single guest operation.

## Payments and webhooks

```mermaid
sequenceDiagram
  participant UI as Checkout UI
  participant API as Express API
  participant Stripe as Stripe

  UI->>API: POST /api/create-payment-intent
  API->>API: Validate amount > 0
  API->>Stripe: Create PaymentIntent
  Stripe-->>API: client_secret
  API-->>UI: client_secret
  Stripe->>API: POST /api/stripe-webhook
  API-->>Stripe: { received: true }
```

The API creates a PaymentIntent with booking ID metadata, but the current visible `PaymentForm` simulates successful payment and the webhook neither verifies the Stripe signature nor updates `bookings.payment_status`. Payment processing is therefore a scaffold/partial integration, not a live payment guarantee.

## API and validation boundaries

- Validation schemas use Drizzle-Zod for persisted entities and Zod for AI operation input/outputs.
- `POST /api/bookings` has server-side date validation and room-type selection.
- `POST /api/chat` validates message length and optional lead details; qualifying requests can create an operation with idempotency.
- Staff operations endpoints enforce session authorization.
- Several legacy hotel CRUD endpoints remain public and should be protected by role checks before a production deployment.

## Verification

The repository provides:

- `npm run check` — TypeScript check
- `npm run build` — Vite client build plus esbuild server bundle
- `npm run db:migrate` — PostgreSQL migration runner
- `npm run test:ai-operations` — configured integration smoke test

The operations smoke script covers staff/demo sessions, blocked anonymous operations access, booking context, intake idempotency, approved action/handoff, deterministic evaluation, rejection protection, cancellation, concurrent cancellation safety, and value metrics. There is no checked-in unit-test suite, browser e2e runner, coverage threshold, or CI workflow.