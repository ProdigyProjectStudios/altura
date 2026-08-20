---
name: Operations handoff safety
description: Durable rule for external staff handoffs when the provider is unavailable.
---

Approved guest operations must never disappear when an external delivery provider fails. Keep the failed provider attempt as an auditable record, create a clearly labeled local fallback delivery, and preserve a retry path for the original provider attempt without creating a second service request.

**Why:** Human approval is the safety boundary, but provider outages must not turn an approved guest request into silent loss or an untraceable duplicate.

**How to apply:** Use this pattern for Slack or any future staff-channel adapter; keep provider delivery status separate from internal action execution and show both states to staff.