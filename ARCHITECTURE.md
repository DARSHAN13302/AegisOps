# AegisOps architecture

## Current implementation

AegisOps is a Next.js App Router application. Better Auth email/password sessions protect the dashboard; Neon/PostgreSQL stores users, personal tenants, memberships, assets, security events, alerts, incidents, integration status and append-only audit records through Drizzle ORM.

Authenticated Next.js routes expose scoped reads for persisted assets, events, alerts and audit data. Release 0.2.0 adds `/api/aegis/records`: authenticated tenant-scoped reads for assets, analyst-submitted events and incidents, plus owner/admin/analyst-only creation. Every successful create writes an audit row in the same database transaction. The UI is the Operations Records workspace.

A separate FastAPI service in `backend/` verifies short-lived signed service tokens, rechecks the current session and active tenant membership, and exposes paginated tenant-scoped reads and audited writes. It remains a separate source component and is not deployed or connected to the web preview by this release.

## Data boundaries

Operations Records reads and writes persisted database records scoped by authenticated user and tenant. Event creation is analyst-submitted, not sensor ingestion. Sensitive text is redacted and metadata is allowlisted before persistence. The SOC dashboard, initial event/alert fixtures, charts and browser-only safety tools remain demonstration data; local changes to those controls do not write security telemetry.

No account sign-in connects a SIEM, monitors network traffic, inspects endpoints or authorizes a response action. Files in Digital Forensics remain browser-only and are not uploaded.

## Deployment boundary

Next.js is the web app. FastAPI is a separate service and must not be represented as deployed merely because its source exists. Before public security use, independently assess authentication and tenant isolation; add gateway rate limiting, operational alerting, key rotation, tamper-evident audit storage, tested backup/recovery and retention/deletion controls; verify CORS, session and deployment configuration; and build only authorized provider adapters with least-privilege credentials and operator approval.
