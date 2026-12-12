# AegisOps architecture

## Current implementation

AegisOps is a Next.js App Router application. Better Auth email/password sessions protect the dashboard; Neon/PostgreSQL stores users, personal tenants, memberships, assets, security events, alerts, incidents, integration status and append-only audit records through Drizzle ORM.

The authentication layer uses Better Auth's username plugin. New registrations choose a 3–30 character username; the server normalizes it to lowercase, validates the allowed character set and reserved names, and checks availability against the existing user table. The client debounces checks to avoid a database request for every keystroke. Sign-in accepts email or username. Existing accounts with no username can continue using email.

The database unique index on user.username is authoritative: it prevents duplicate canonical usernames if two registrations race after both availability checks return true. Better Auth's database-backed rate-limit storage shares counters across app instances; the username check and credential endpoints have stricter per-IP limits. The availability endpoint is disabled in the production deployment while self-service registration is disabled there.

Authenticated Next.js routes expose scoped reads for persisted assets, events, alerts and audit data. Release 0.2.0 adds /api/aegis/records: authenticated tenant-scoped reads for assets, analyst-submitted events and incidents, plus owner/admin/analyst-only creation. Every successful create writes an audit row in the same database transaction. The UI is the Operations Records workspace.

A separate FastAPI service in backend/ verifies short-lived signed service tokens, rechecks the current session and active tenant membership, and exposes paginated tenant-scoped reads and audited writes. It remains a separate source component and is not deployed or connected to the web preview by this release.

## Data boundaries

Operations Records reads and writes persisted database records scoped by authenticated user and tenant. Event creation is analyst-submitted, not sensor ingestion. Sensitive text is redacted and metadata is allowlisted before persistence. Usernames are account identifiers, not proof of identity; avoid using sensitive personal information as a username.

The SOC dashboard, initial event/alert fixtures, charts and browser-only safety tools remain demonstration data; local changes to those controls do not write security telemetry. No account sign-in connects a SIEM, monitors network traffic, inspects endpoints or authorizes a response action. Files in Digital Forensics remain browser-only and are not uploaded.

## Deployment boundary

Apply backend/migrations/003_auth_username_availability.sql before deploying the username-enabled code. It adds two nullable columns to the existing Better Auth user table, a unique username index, and the rateLimit table required for database-backed rate limiting.

Next.js is the web app. FastAPI is a separate service and must not be represented as deployed merely because its source exists. Before public security use, independently assess authentication and tenant isolation; validate proxy-derived client IP handling for rate limits; add operational alerting, key rotation, tamper-evident audit storage, tested backup/recovery and retention/deletion controls; verify CORS, session and deployment configuration; and build only authorized provider adapters with least-privilege credentials and operator approval.

## Cache Ledger

AegisOps has a PostgreSQL-backed cache ledger for short-lived derived values. The first read-through cache stores only per-user/per-tenant dashboard counts for 30 seconds. Cache reads increment hit counters; expired or absent entries are recomputed and written back. Successful Operations Records creates invalidate the dashboard summary within the same transaction. The management API returns metadata only and restricts invalidation/purge operations to workspace owners and admins; those actions write durable audit rows. The cache table has per-tenant/per-user unique keys, expiry indexes, a 64 KiB value limit and TTL bounded to one hour.
