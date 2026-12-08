<div align="center">

**HOSPITALITY · GUEST OPERATIONS · HUMAN APPROVAL**

# Altura

### From guest request to a reviewable operational decision.

[Explore the demo](https://altura.digitalprodigy.dev) · [Architecture](docs/architecture.md) · [AI operations](#ai-operations-workflow) · [Production boundaries](#known-limitations-and-production-boundaries)

</div>

| **REQUEST** | **REVIEW** | **HANDOFF** |
| :--- | :--- | :--- |
| A guest message enters a structured triage workflow. | Staff inspect and approve or reject the proposed action. | Approved work is recorded and sent to Slack or an audited local fallback. |

Altura is a portfolio prototype. Its payment UI and room inventory have documented production limitations.

---

# Altura

Altura is a full-stack hospitality operations prototype that combines a hotel booking experience with an approval-gated AI operations workflow. It is designed as a technical case study: a guest request can be classified, enriched with reservation context, proposed to staff, executed through a narrow allowlist, handed off to a team channel, and retained as audit evidence.

**Live demo:** [altura.digitalprodigy.dev](https://altura.digitalprodigy.dev)

> **Scope note:** Altura is a portfolio/demo application. Its strongest implemented workflow is controlled guest operations—not autonomous hotel management. The booking availability model, checkout UI, sample hotel content, and older marketing collateral have important production boundaries documented below.

![Altura AI Operations command center](screenshots/ai-operations-admin.jpg)

## What it demonstrates

- A React + TypeScript client with Wouter routing, TanStack Query, React Hook Form, Zod validation, Tailwind, and shadcn/Radix primitives.
- An Express + TypeScript API with PostgreSQL persistence through Drizzle and a memory-store fallback for local development without `DATABASE_URL`.
- A guarded guest-operations workflow: deterministic/optional LLM analysis → booking context → staff decision → allowlisted execution → Slack or audited local handoff → evidence.
- Server-side staff sessions, PostgreSQL-backed sessions when a database is configured, operation-level audit records, idempotent chat intake, and compare-and-set claims for competing decisions.
- Versioned PostgreSQL migrations, startup migration execution, a deterministic evaluation set, and an authenticated integration smoke test.

## Product problem

Hotels receive guest messages across channels, but operational context, recommendations, decisions, and team handoffs frequently live in separate systems. Altura demonstrates a bounded workflow for turning a qualifying concierge request into a reviewable operation:

1. A guest submits a booking request or concierge message.
2. The backend identifies qualifying operational intent and resolves a recent active booking by guest email when possible.
3. The policy classifier returns a structured recommendation and one of three allowed actions.
4. A staff member reviews the evidence and explicitly approves or rejects it.
5. An approved action creates a service request, cancels an eligible linked booking, or records no action.
6. Service-request work is handed to configured Slack or an audited local fallback.

The workflow is deliberately **human-in-the-loop**. The model never independently changes a booking or creates a service request.

## Core experiences

| Experience | Implemented behavior |
| --- | --- |
| Guest booking | Collects guest/date/room-type details, validates on client and server, calculates a server-side total from the first active room of that type, and persists a pending booking. |
| Concierge chat | Captures messages and optional lead information. Qualifying operational phrases create a persisted operations item; other messages receive a concierge response. |
| Operations command center | Staff can inspect triage, booking context, audits, delivery state, evaluation runs, operational metrics, and scenario-based value estimates. |
| Staff access | Credential login uses a signed server session. `/admin-login` also exposes a deliberately labeled one-click demo reviewer session unless `ALTURA_DEMO_ACCESS=false`. |
| Controlled handoff | Approved service requests attempt the configured Slack channel with an 8-second bound; failures are retained and produce a local audited delivery fallback. |

## Architecture

```mermaid
flowchart LR
  Guest[Guest browser] --> Client[React client]
  Staff[Staff or demo reviewer] --> Client
  Client --> API[Express API]
  API --> Policy[Deterministic policy\noptional structured LLM]
  API --> Store[Drizzle storage]
  Store --> PG[(PostgreSQL)]
  API --> Stripe[Stripe PaymentIntent API]
  API --> Slack[Slack connector]
  Slack --> Team[Configured operations channel]
```

See [docs/architecture.md](docs/architecture.md) for the request, auth, data-model, booking, payment, and operations-lifecycle diagrams.

### Frontend

- React 18 + TypeScript
- Vite
- Wouter route handling
- TanStack Query for API state
- React Hook Form + Zod for the booking form
- Tailwind CSS + shadcn/Radix UI primitives

### Backend and data

- Node.js + Express + TypeScript
- Drizzle ORM using the `node-postgres` adapter
- PostgreSQL is used when `DATABASE_URL` is configured; `MemStorage` is a local development fallback.
- `npm run db:migrate` applies the checked-in Drizzle migration. Startup also runs migrations before registering routes.
- `connect-pg-simple` persists staff sessions to PostgreSQL when a database is configured.

### Integrations

- **Slack:** The Replit connector posts an approved service request only to `SLACK_OPERATIONS_CHANNEL_ID`. If the destination is not configured or the request fails/times out, Altura retains the failed attempt and writes an audited local fallback delivery.
- **OpenAI (optional):** A structured operation-analysis path is available only when `ENABLE_LIVE_AI_OPERATIONS=true` and `OPENAI_API_KEY` is configured. The default deterministic policy remains the fallback for disabled, invalid, unavailable, timed-out, or rate-limited model calls.
- **Stripe (partial):** The API can create a PaymentIntent and returns its client secret. The visible `PaymentForm` currently simulates payment completion, and `/api/stripe-webhook` acknowledges requests without signature verification or booking payment-state reconciliation. This is not a production payment implementation.

## How the booking flow works

1. The client validates name, email, phone, dates, room type, guest count, and check-out-after-check-in.
2. `POST /api/bookings` revalidates the payload using the shared schema.
3. The API rejects dates in the past and invalid date order.
4. The API selects the first room matching the requested type where `isAvailable !== false`.
5. It calculates `nights × room.price`, stores a pending/unpaid booking, and returns it to the client.

### Booking integrity boundary

This is a request/reservation prototype, **not** a full inventory engine. It does not model a room-night calendar, overlap exclusion, hold expiry, allocation, or transactional capacity lock. Concurrent requests can select the same available room type. The booking flow should therefore be described as an inquiry/pending reservation workflow until inventory controls are implemented.

## AI operations workflow

```mermaid
sequenceDiagram
  participant G as Guest
  participant C as Concierge chat
  participant P as Policy / optional LLM
  participant DB as PostgreSQL
  participant S as Staff
  participant H as Slack or local handoff

  G->>C: Message + optional email + request ID
  C->>DB: Resolve newest active booking by email
  C->>P: Structured triage
  P-->>C: Intent, priority, details, action, confidence
  C->>DB: Persist awaiting_approval operation + audits
  S->>DB: Review and approve/reject
  alt Approved
    S->>DB: Atomically claim executing
    DB->>DB: Create service request or conditionally cancel booking
    DB->>H: Deliver handoff / record fallback
    DB->>DB: Mark approved + append audits
  else Rejected
    S->>DB: Mark rejected + append audit
  end
```

### Safety and reliability controls

- Stable client request IDs are hashed into operation idempotency keys.
- Staff-only operations routes use signed server sessions. Audit actors come from the verified session, not a request body field.
- Approvals claim an `executing` state before work and only become `approved` after required action/audit completion.
- Failed execution is persisted as `execution_failed` and has a staff retry route.
- Cancellation uses a conditional booking status update so two concurrent cancellation operations cannot both succeed.
- Slack delivery is bounded by an 8-second timeout, and failures create a separate local fallback record without deleting the failed provider attempt.
- A fixed hospitality evaluation endpoint reports intent/action accuracy, safe-action rate, latency, fallback use, and confidence calibration.

## Data model

| Area | Tables |
| --- | --- |
| Hotel | `users`, `rooms`, `bookings`, `reviews`, `amenities` |
| Operations | `ai_operations`, `ai_operation_audits`, `service_requests`, `ai_operation_deliveries`, `ai_evaluation_runs` |
| Sessions | `altura_staff_sessions` (created by `connect-pg-simple` when PostgreSQL sessions are enabled) |

`ai_operations` may reference a booking. Audit records and delivery records reference an operation; service requests may reference both an operation and booking. The full relationship map is in [docs/architecture.md](docs/architecture.md).

## API surface

| Area | Representative endpoints |
| --- | --- |
| Staff session | `POST/GET/DELETE /api/admin/session`, `POST /api/admin/demo-session` |
| Hotel data | `/api/rooms`, `/api/bookings`, `/api/reviews`, `/api/amenities`, `/api/users` |
| Concierge | `POST /api/chat`, `POST /api/leads` |
| Operations | `/api/ai-operations`, `/metrics`, `/:id`, `/:id/decision`, `/:id/execution/retry`, `/:id/handoff/retry`, `/evaluations`, `/evaluations/run` |
| Payments | `POST /api/create-payment-intent`, `POST /api/stripe-webhook` |

Operations reads, decisions, retries, metrics, and evaluations require staff authentication. Most of the earlier hotel CRUD endpoints are not role-protected; this is a known production boundary.

## Local development

### Prerequisites

- Node.js 20+
- PostgreSQL for durable application data and staff sessions
- A Stripe test secret key, because the server initializes Stripe at startup

### Run

```bash
npm install
cp .env.example .env
# Fill DATABASE_URL, SESSION_SECRET, and a Stripe test secret key.
npm run db:migrate
npm run dev
```

The development app listens on port `5000` by default. Open `/admin-login` and use **Enter Demo Workspace** for the reviewer session, or use the configured staff credentials.

### Verification

```bash
npm run check
npm run build
npm run db:migrate

BASE_URL=http://127.0.0.1:5000 \
STAFF_PASSWORD=your-configured-staff-password \
npm run test:ai-operations
```

The smoke test creates safe demo bookings/operations and verifies staff/demo sessions, anonymous-operation rejection, intake, booking context, idempotency, controlled approval, handoff/fallback behavior, deterministic evaluation, rejection protection, cancellation, concurrent cancellation safety, and value metrics. It is an integration smoke test, not a full unit/e2e/coverage suite.

## Environment variables

Use [`.env.example`](.env.example) as the canonical reference. Do not commit real values.

| Variable | Purpose |
| --- | --- |
| `DATABASE_URL` | PostgreSQL connection used by Drizzle and durable staff sessions. Required in production. |
| `SESSION_SECRET` | Required session signing secret. |
| `STRIPE_SECRET_KEY` | Required by the current server startup path; use a Stripe test key for development. |
| `ALTURA_STAFF_USERNAME`, `ALTURA_STAFF_PASSWORD` | Credential staff access. |
| `ALTURA_DEMO_ACCESS` | Set `false` to disable the public demo-session route. |
| `SLACK_OPERATIONS_CHANNEL_ID` | Explicit Slack destination for operations handoff. |
| `ENABLE_LIVE_AI_OPERATIONS`, `OPENAI_API_KEY` | Enable optional structured LLM analysis. |

## Project structure

```text
client/                 React application and pages
server/                 Express routes, storage, sessions, migrations startup
shared/                 Drizzle schema, shared types, brand configuration
migrations/             Versioned PostgreSQL migration files
scripts/                Authenticated AI operations smoke test
docs/                   Architecture and implementation documentation
screenshots/            Curated product evidence
```

## Deployment

The repository is configured and tested as a Replit-hosted Node application. It expects a platform-provided `PORT`, runs database migrations at startup, and uses secure session cookies in production. No Dockerfile, GitHub Actions workflow, or non-Replit deployment target is currently provided or tested.

## Known limitations and production boundaries

- Hotel content, prices, imagery, and operational data are demo/sample material.
- Room availability is not room-night inventory management.
- Public/demo session access is intentionally available for portfolio review; disable it with `ALTURA_DEMO_ACCESS=false` in a non-demo environment.
- The guest/staff user model is not a complete customer identity system; several core hotel CRUD endpoints are public.
- Payment UI and Stripe webhook handling are incomplete for live commerce.
- The OpenAI path uses process-local counters/circuit state and should be externalized for multi-instance production use.
- The Slack fallback is an internal audited delivery record, not a substitute for an external service desk.
- There is no checked-in CI workflow, unit test suite, browser test suite, or coverage threshold.

## Legacy collateral

This repository includes older sales/marketing documents from the original project package. They are not the source of truth for implemented behavior or production readiness. This README, [docs/architecture.md](docs/architecture.md), the checked-in migration, and the source code are canonical for technical review.