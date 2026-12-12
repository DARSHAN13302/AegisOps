# Deployment readiness

The Next.js preview now has Better Auth, Neon persistence, tenant-scoped Next.js API routes, account usernames and an optional standalone FastAPI service. The application remains a demonstration and is not production-ready as a cybersecurity service. Do not use it to protect or respond to real infrastructure.

## Database migration prerequisite

Before deploying the username-enabled feature branch or running it against a Neon database, apply backend/migrations/003_auth_username_availability.sql through the approved Neon migration workflow. It adds nullable username and displayUsername columns to public.user, a unique index on username, and the rateLimit table used by Better Auth database-backed rate limiting. The migration is idempotent and does not change existing account IDs, email addresses, password records or sessions.

Do not deploy the new auth configuration before this migration is applied: database-backed rate limiting requires the rateLimit table, and the username plugin requires the user columns and unique index. Do not paste database URLs or credentials into issue comments, chat, source control or build logs.

## Next.js web app

The connected project supplies DATABASE_URL and BETTER_AUTH_SECRET. Keep both server-only. BETTER_AUTH_SECRET must be a high-entropy value of at least 32 characters; Better Auth fails closed when it is missing or too short. AEGIS_SERVICE_TOKEN_SECRET is a separate high-entropy value of at least 32 characters used only to sign web-to-FastAPI service tokens. BETTER_AUTH_URL is optional; without it the app uses the Vercel deployment URL cascade. The code configures exact local/v0 origins only in development and exact Vercel origins in production. Self-service registration is disabled in production and remains available in development and Vercel Preview.

Username checks are debounced by the sign-up form. The username endpoint allows up to 12 requests per IP per 60 seconds; sign-up and sign-in endpoints have stricter request limits. Rate-limit counters are stored in PostgreSQL so limits are shared across application instances. The public username-check endpoint is disabled when deployed to the production environment because self-service sign-up is disabled there. Verify reverse-proxy IP headers and trusted-proxy configuration before enabling public registration in a production environment.

## Separate FastAPI service

backend/ is a separate Python application; it is not hosted by the Next.js runtime and is not deployed by this repository. For a separate deployment, configure:

- DATABASE_URL for the same Neon database used by Next.js.
- AEGIS_SERVICE_TOKEN_SECRET with the same dedicated high-entropy value configured for the Next.js project; never reuse BETTER_AUTH_SECRET. FastAPI validates five-minute bearer tokens signed by server-side Next.js code, including issuer, audience, user, tenant, session, token ID, and permission scopes. Do not expose service tokens through browser-facing routes; revoked or expired Better Auth sessions invalidate their bound tokens.
- AEGIS_TRUSTED_ORIGINS as a comma-separated list of exact frontend origins (scheme and host, no wildcard or path).

The service provides /health/live and /health/ready. Domain DDL is versioned in backend/migrations/001_aegis_domain.sql and backend/migrations/002_aegis_domain_foreign_keys.sql; apply schema changes through the connected Neon migration workflow before deploying the service. The API does not auto-run migrations at startup. Configure a gateway with rate limiting before public exposure. Use the backend/requirements.txt dependency set and run tests before packaging. Do not expose database credentials or the shared auth secret in browser code, logs, or source control.

## Production gaps

Before real security operations, independently assess authentication and tenant authorization; verify rate limiting and abuse monitoring; define key rotation, audit tamper-evidence, retention/deletion, and backup/recovery; verify deployment headers, CORS, session persistence, and incident support; and add only authorized provider adapters. No current UI feature establishes live monitoring, forensic custody, or a containment capability. A local build or preview is not evidence that production controls are active.

## Cache Ledger migration

Before deploying the cache-ledger feature branch, apply `backend/migrations/004_aegis_cache_ledger.sql` to the target database after migrations 001–003. The dashboard falls back to uncached database counts if the cache table is unavailable, but the Cache Ledger screen will not operate until migration 004 is applied. Expired entries are ignored on read; automated scheduled cleanup is not configured yet, so an owner/admin can purge expired rows from the Cache Ledger screen. Do not deploy this change against production before testing it against an isolated database and reviewing the migration.
