# AegisOps

AegisOps is an early-stage, defensive-first cybersecurity operations platform. Release 0.2.0 adds a persistent Operations Records workspace for authenticated asset registration, analyst-submitted security events, and incident records. The account-improvements branch adds case-normalized usernames, live username availability feedback, and username-based sign-in.

## Current implementation

- Next.js App Router frontend with Better Auth email/password sessions.
- Neon/PostgreSQL persistence using Drizzle ORM.
- Per-user personal tenant and tenant/user-scoped data access.
- Persistent asset, security-event, incident, alert and audit data models.
- Authenticated Next.js API routes and a separate FastAPI service with signed short-lived service tokens.
- Operations Records workspace: read and create assets, analyst-submitted events and incidents; each successful create is accompanied by an audit record.
- Account registration checks username availability against the Better Auth user table, with lowercase normalization and a PostgreSQL unique index.
- Sign-in accepts either email or username; existing email-based accounts remain supported.
- Database-backed rate limits protect username checks and authentication requests.
- Server-side input bounds, severity/status allowlists, explicit timestamp timezone validation, sensitive-text redaction and metadata allowlisting.
- Existing SOC charts, sample alerts and security demonstration workspaces remain clearly labelled simulated data.

## Important boundaries

The username availability endpoint is public while self-service registration is enabled in development and preview. It reveals only whether a requested username is available, is rate limited, and is disabled on the production deployment where self-service sign-up is also disabled. A unique database index remains the final duplicate-prevention control.

The new event form records information entered by an authenticated analyst. It does not ingest live endpoint, network, SIEM or EDR telemetry. No external provider connector, device agent, USB control, hardware integration, malware scanner, automatic containment or autonomous response is active. The FastAPI service remains a separately deployable component and must not be described as deployed unless independently deployed and verified.

Do not use this prototype to protect production infrastructure or submit real confidential incident evidence. Review ARCHITECTURE.md, SECURITY.md, THREAT_MODEL.md, LIMITATIONS.md, INTEGRATIONS.md, DEPLOYMENT.md and RELEASE_NOTES.md.

## Development

- Install with pnpm install --frozen-lockfile.
- Run frontend tests with pnpm test.
- Run TypeScript validation with pnpm run typecheck.
- Build with pnpm run build.
- Run the separate FastAPI suite from backend/ using PYTHONPATH=. pytest.

Before testing the username-enabled branch against Neon, apply backend/migrations/003_auth_username_availability.sql. Use an isolated CI database for CI secrets. Never commit database URLs, auth secrets, provider credentials, service tokens or real telemetry.

## Cache Ledger

A tenant- and user-scoped PostgreSQL-backed cache stores small dashboard summaries with a short TTL. The Cache Ledger screen displays entry metadata and usage counters, while cache invalidation actions are recorded in the durable audit ledger. Apply `backend/migrations/004_aegis_cache_ledger.sql` before deploying this feature. Cached payloads are restricted to small, non-sensitive derived data; this MVP is not a Redis replacement.
