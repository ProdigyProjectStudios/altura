---
name: PostgreSQL driver compatibility
description: The configured development database is standard PostgreSQL and is incompatible with the Neon HTTP adapter used by the original server.
---

Use the node-postgres Drizzle adapter for this project’s configured database.

**Why:** The Neon HTTP adapter could connect but failed while decoding even simple empty result sets, causing every rooms and bookings API request to return a server error.

**How to apply:** Keep the server on the node-postgres adapter whenever it accesses the workspace database. After schema changes, apply the development schema before testing API-backed user flows.