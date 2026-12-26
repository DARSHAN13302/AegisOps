# Deployment readiness

AegisOps has two separately deployed Vercel projects: the Next.js web app (`aegisops-security-platform-prototype`, production alias `https://v0-aegisops.vercel.app`) and FastAPI API (`aegis-ops`, production alias `https://aegis-ops-ivory.vercel.app`). TinyFish confirmed the API live and readiness health routes returned HTTP 200 on 26 December 2026. The 0.3.0 Next.js feature branch is not deployed; its Preview is blocked by Verified Commits protection and the team's Hobby deployment allowance. This verification is not a production-security approval. Do not use the app to protect or respond to real infrastructure.

## Next.js web app

The connected project supplies `DATABASE_URL` and `BETTER_AUTH_SECRET`. Keep both server-only. The optional AI assistant also reads `GEMINI_API_KEY` (server-only) and optional `GEMINI_MODEL` (default `gemini-3.1-flash-lite`). Never name the key `NEXT_PUBLIC_GEMINI_API_KEY`, place it in client code, or paste it into an issue or chat. `BETTER_AUTH_SECRET` must be a high-entropy value of at least 32 characters; Better Auth fails closed when it is missing or too short. `AEGIS_SERVICE_TOKEN_SECRET` is a separate high-entropy value of at least 32 characters used only to sign web-to-FastAPI service tokens. `BETTER_AUTH_URL` is optional; without it the app uses the Vercel deployment URL cascade. The code configures exact local/v0 origins only in development and exact Vercel origins in production. Self-service registration is disabled in production and remains available in development and Vercel Preview; production registration requires additional verification, recovery, and abuse controls. Never add wildcard origins or disable Better Auth CSRF/origin checks.

## Separate FastAPI service

`backend/` is a separate Python application hosted independently of Next.js by the Vercel project `aegis-ops`. The production project has the required environment-variable names `DATABASE_URL`, `AEGIS_SERVICE_TOKEN_SECRET`, and `AEGIS_TRUSTED_ORIGINS` configured; secret values were not read. To reproduce or move this deployment, configure:

- `DATABASE_URL` for the same Neon database used by Next.js.
- `AEGIS_SERVICE_TOKEN_SECRET` with the same dedicated high-entropy value configured for the Next.js project; never reuse `BETTER_AUTH_SECRET`. FastAPI validates five-minute bearer tokens signed by server-side Next.js code, including issuer, audience, user, tenant, session, token ID, and permission scopes. Do not expose service tokens through browser-facing routes; revoked or expired Better Auth sessions invalidate their bound tokens.
- `AEGIS_TRUSTED_ORIGINS` as a comma-separated list of exact frontend origins (scheme and host, no wildcard or path).

The service provides `/health/live` and `/health/ready`. Domain DDL is versioned in `backend/migrations/001_aegis_domain.sql`; apply schema changes through the connected Neon migration workflow before deploying the service. The API does not auto-run migrations at startup. The API is internet-reachable. Five anonymous read-only requests to `/v1/me`, `/v1/assets`, `/v1/events`, `/v1/integrations`, and `/v1/audit` were rejected with `Bearer token required`; no records were returned. The production `/openapi.json` and `/docs` endpoints are public. The deployed schema does not yet formally declare Bearer authentication or 401/403 responses; this feature branch adds `HTTPBearer`, an explicit OpenAPI security scheme, and regression tests. That documentation fix is not live until a verified, permitted API deployment. Add gateway-level rate limiting and abuse monitoring before treating the API as a production security service; no distributed application rate limiter is implemented. Use the `backend/requirements.txt` dependency set and run tests before packaging. Do not expose database credentials or the shared auth secret in browser code, logs, or source control.

## Production gaps

Before real security operations, independently assess authentication and tenant authorization; add rate limiting and abuse monitoring; define key rotation, audit tamper-evidence, retention/deletion, and backup/recovery; verify deployment headers, CORS, session persistence, and incident support; and add only authorized provider adapters. No current UI feature establishes live monitoring, forensic custody, or a containment capability. A local build or preview is not evidence that production controls are active.


## Optional Gemini assistant

Set GEMINI_API_KEY for the chosen deployment environment using the hosting provider's encrypted environment-variable settings. In local development, use an untracked .env.local; .env.example contains only variable names and safe defaults. The assistant uses Google's Interactions API with store=false. The authenticated GET /api/aegis/assistant endpoint reveals only the configured flag and model name, not the secret. POST /api/aegis/assistant is the model call and is not a read-only health check.

No key is included in this repository. A user must create/configure one in Google AI Studio. Free Tier access is eligibility- and quota-dependent and Google states Free-tier content may be used to improve products; do not send confidential or personal data. Do not configure billing unless the owner explicitly decides to use paid services. See AI_SETUP.md.


## Current feature-branch preview note

The 0.3.0 AI Help/Voice feature branch is validated by GitHub Actions run [#48](https://github.com/DARSHAN13302/AegisOps/actions/runs/51918069738), but its Vercel Preview deployment is currently blocked before the build starts by the project's **Verified Commits** protection. Vercel reports `BLOCKED` with a link to its verified-commits setting. Do not weaken this protection merely to publish a preview. To obtain a Preview, publish the branch with commits satisfying the project's verified-commit requirement or have the project owner explicitly review the deployment-protection setting. No production release has been made from this feature branch.

The Gemini endpoint also remains optional: set `GEMINI_API_KEY` only as a server-side Vercel environment variable for the chosen environment. The key has not been committed, and successful live Gemini inference is not part of the CI run.
