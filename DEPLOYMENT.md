# Deployment readiness

The Next.js preview now has Better Auth, Neon persistence, tenant-scoped Next.js API routes, and an optional standalone FastAPI service. The application remains a demonstration and is not production-ready as a cybersecurity service. Do not use it to protect or respond to real infrastructure.

## Next.js web app

The connected project supplies `DATABASE_URL` and `BETTER_AUTH_SECRET`. Keep both server-only. `BETTER_AUTH_SECRET` must be a high-entropy value of at least 32 characters; Better Auth fails closed when it is missing or too short. `AEGIS_SERVICE_TOKEN_SECRET` is a separate high-entropy value of at least 32 characters used only to sign web-to-FastAPI service tokens. `BETTER_AUTH_URL` is optional; without it the app uses the Vercel deployment URL cascade. The code configures exact local/v0 origins only in development and exact Vercel origins in production. Self-service registration is disabled in production and remains available in development and Vercel Preview; production registration requires additional verification, recovery, and abuse controls. Never add wildcard origins or disable Better Auth CSRF/origin checks.

## Separate FastAPI service

`backend/` is a separate Python application; it is not hosted by the Next.js runtime and is not deployed by this repository. For a separate deployment, configure:

- `DATABASE_URL` for the same Neon database used by Next.js.
- `AEGIS_SERVICE_TOKEN_SECRET` with the same dedicated high-entropy value configured for the Next.js project; never reuse `BETTER_AUTH_SECRET`. FastAPI validates five-minute bearer tokens signed by server-side Next.js code, including issuer, audience, user, tenant, session, token ID, and permission scopes. Do not expose service tokens through browser-facing routes; revoked or expired Better Auth sessions invalidate their bound tokens.
- `AEGIS_TRUSTED_ORIGINS` as a comma-separated list of exact frontend origins (scheme and host, no wildcard or path).

The service provides `/health/live` and `/health/ready`. Domain DDL is versioned in `backend/migrations/001_aegis_domain.sql`; apply schema changes through the connected Neon migration workflow before deploying the service. The API does not auto-run migrations at startup. Configure a gateway with rate limiting before public exposure; no rate limiter is built into this first slice. Use the `backend/requirements.txt` dependency set and run tests before packaging. Do not expose database credentials or the shared auth secret in browser code, logs, or source control.

## Production gaps

Before real security operations, independently assess authentication and tenant authorization; add rate limiting and abuse monitoring; define key rotation, audit tamper-evidence, retention/deletion, and backup/recovery; verify deployment headers, CORS, session persistence, and incident support; and add only authorized provider adapters. No current UI feature establishes live monitoring, forensic custody, or a containment capability. A local build or preview is not evidence that production controls are active.
