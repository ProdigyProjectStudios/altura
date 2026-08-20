---
name: Operations authorization
description: Security boundary for guest-operation data, approvals, and side effects.
---

Treat every operations read, evaluation, approval, retry, and related side effect as staff-only. Derive the audit actor from the verified server-side session, never from the browser. Claim a pending operation atomically into a non-terminal execution state before creating any internal action or external delivery; only mark it approved after the action and audit records complete.

**Why:** Client-side state and caller-supplied actor names can be forged; non-atomic approval checks allow duplicate guest actions under concurrent requests. A terminal approval written before the action completes can make an outage or booking race look successful and prevent recovery.

**How to apply:** Any new operations route must enforce staff authorization. Any new decision path must use the existing compare-and-set claim pattern before an action, booking change, or provider handoff, preserve an auditable recoverable failure state, and provide an idempotent recovery path where an internal action may already have been applied.