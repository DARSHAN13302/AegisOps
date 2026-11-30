# Deployment readiness

The Next.js preview now has Better Auth, Neon persistence, tenant-scoped Next.js API routes, and an optional standalone FastAPI service. The application remains a demonstration and is not production-ready as a cybersecurity service. Do not use it to protect or respond to real infrastructure.

## Next.js web app

The connected project supplies `DATABASE_URL` and `BETTER_AUTH_SECRET`. Keep both server-only. `BETTER_AUTH_SECRET` must be a randomly generated value of at least 32 characters; sign-in, sign-up, and FastAPI token issuance fail closed when it is shorter. `BETTER_AUTH_URL` is optional; without it the app uses the Vercel deployment URL cascade. The code configures exact local/v0 origins only in development and exact Vercel origins in production. Never add wildcard origins or disable Better Auth CSRF/origin checks.

## Separate FastAPI service

`backend/` is a separate Python application; it is not hosted by the Next.js runtime and is not deployed by this repository. For a separate deployment, configure:

- `DATABASE_URL` for the same Neon database used by Next.js.
- `BETTER_AUTH_SECRET` with the same secret value configured for the web project; FastAPI derives a dedicated signing key from it and validates five-minute bearer tokens from `/api/aegis/token`.
- `AEGIS_TRUSTED_ORIGINS` as a comma-separated list of exact frontend origins (scheme and host, no wildcard or path).

The service provides `/health/live` and `/health/ready`. Domain DDL is versioned in `backend/migrations/001_aegis_domain.sql`; apply schema changes through the connected Neon migration workflow before deploying the service. The API does not auto-run migrations at startup. Configure a gateway with rate limiting before public exposure; no rate limiter is built into this first slice. Use the `backend/requirements.txt` dependency set and run tests before packaging. Do not expose database credentials or the shared auth secret in browser code, logs, or source control.

## Production gaps

Before real security operations, independently assess authentication and tenant authorization; add rate limiting and abuse monitoring; define key rotation, audit tamper-evidence, retention/deletion, and backup/recovery; verify deployment headers, CORS, session persistence, and incident support; and add only authorized provider adapters. No current UI feature establishes live monitoring, forensic custody, or a containment capability. A local build or preview is not evidence that production controls are active.
