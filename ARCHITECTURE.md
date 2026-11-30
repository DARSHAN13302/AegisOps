# AegisOps architecture

## Current implementation

The application is a Next.js App Router frontend. The existing SOC dashboard, demos, and workspaces remain in `components/aegis-ops.tsx`, `components/aegisops-workspace.tsx`, and `lib/aegisops-modules.ts`. Better Auth email/password sessions protect the dashboard; Neon/PostgreSQL stores users, personal tenants, memberships, assets, security events, alerts, and append-only audit records through a shared `pg` pool and Drizzle schema.

Authenticated Next.js routes expose scoped reads at `/api/aegis/{status,assets,events,alerts,audit}`. `/api/aegis/token` issues a five-minute, audience-bound API token from the authenticated server session. The separately deployable FastAPI service in `backend/` verifies that signature, rechecks the current Better Auth session and active tenant membership on each request, and exposes paginated reads and audit-backed asset/event/alert operations. Python SQL uses asyncpg parameters; schema history is versioned under `backend/migrations/` and is applied through the Neon migration workflow, not on application startup.

## Data boundaries

Persisted record counts are loaded from PostgreSQL and labeled separately from the original simulated dashboard. Existing charts, initial event/alert fixtures, and browser-only safety tools remain demonstration data; local changes to those controls do not write production telemetry. A signed-in account does not connect a SIEM, monitor traffic, inspect endpoints, or authorize a response action. Files in Digital Forensics remain browser-only and are not uploaded.

All database reads/writes include both the authenticated user and tenant identifiers. FastAPI additionally checks membership and tenant status using the database on every token-authenticated request. Audit writes accompany workspace bootstrap and API mutations; the API exposes no audit update/delete route. Cross-user tenant administration, live provider adapters, rate limiting, tamper-evident audit storage, and automated retention are not implemented.

## Deployment boundary

Next.js is the Vercel-hosted web app. FastAPI is a separate service and must not be represented as deployed merely because its source exists. Deploy it only with the same Neon database, `BETTER_AUTH_SECRET`, and exact frontend origins configured; put a rate-limiting gateway in front before public exposure. See `DEPLOYMENT.md`, `SECURITY.md`, and `LIMITATIONS.md` for current prerequisites.
