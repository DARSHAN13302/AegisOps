# AegisOps

AegisOps is an early-stage, defensive-first cybersecurity operations platform. Release 0.2.0 adds a persistent Operations Records workspace for authenticated asset registration, analyst-submitted security events, and incident records.

## Current implementation

- Next.js App Router frontend with Better Auth email/password sessions.
- Neon/PostgreSQL persistence using Drizzle ORM.
- Per-user personal tenant and tenant/user-scoped data access.
- Persistent asset, security-event, incident, alert and audit data models.
- Authenticated Next.js API routes and a separate FastAPI service with signed short-lived service tokens.
- Operations Records workspace: read and create assets, analyst-submitted events and incidents; each successful create is accompanied by an audit record.
- Server-side input bounds, severity/status allowlists, explicit timestamp timezone validation, sensitive-text redaction and metadata allowlisting.
- Existing SOC charts, sample alerts and security demonstration workspaces remain clearly labelled simulated data.

## Important boundaries

The new event form records information entered by an authenticated analyst. It does not ingest live endpoint, network, SIEM or EDR telemetry. No external provider connector, device agent, USB control, hardware integration, malware scanner, automatic containment or autonomous response is active. The FastAPI service remains a separately deployable component and must not be described as deployed unless independently deployed and verified.

Do not use this prototype to protect production infrastructure or submit real confidential incident evidence. Review `ARCHITECTURE.md`, `SECURITY.md`, `THREAT_MODEL.md`, `LIMITATIONS.md`, `INTEGRATIONS.md`, `DEPLOYMENT.md` and `RELEASE_NOTES.md`.

## Development

- Install with `pnpm install --frozen-lockfile`.
- Run frontend tests with `pnpm test`.
- Run TypeScript validation with `pnpm run typecheck`.
- Build with `pnpm run build`.
- Run the separate FastAPI suite from `backend/` using `PYTHONPATH=. pytest`.

Use an isolated CI database for CI secrets. Never commit database URLs, auth secrets, provider credentials, service tokens or real telemetry.
