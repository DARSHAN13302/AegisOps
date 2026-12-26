# AegisOps

AegisOps is an early-stage, defensive-first cybersecurity operations workspace. Release 0.3.0 adds a read-only Gemini-powered help assistant with browser voice controls, a safe notebook starter, an integrations health-check page, a documentation hub, and a monochrome black-and-white interface alongside the persistent Operations Records workspace.

## Current implementation

- Next.js App Router frontend with Better Auth email/password sessions.
- Neon/PostgreSQL persistence using Drizzle ORM.
- Per-user personal tenant and tenant/user-scoped data access.
- Persistent asset, security-event, incident, alert and audit data models.
- Authenticated Next.js API routes and a separate FastAPI service with signed short-lived service tokens.
- Operations Records workspace: read and create assets, analyst-submitted events and incidents; each successful create is accompanied by an audit record.
- Server-side input bounds, severity/status allowlists, explicit timestamp timezone validation, sensitive-text redaction and metadata allowlisting.
- Optional AegisOps Assist uses the Gemini Interactions API from a server-side route, with a read-only status check, stateless provider requests, bounded input/output, a per-instance throttle, and four defensive guidance roles.
- Browser speech-to-text input and speech-synthesis read-aloud, subject to browser support and microphone permission.
- AI Lab with downloadable synthetic .ipynb starter, Google Colab, local Jupyter, Kaggle Notebook and Google AI Studio links, Gemini key setup, and local Ollama guidance.
- Integrations page with authenticated GET-only database/Gemini status checks; Documentation page with source-controlled project guides.
- Existing SOC charts, sample alerts and security demonstration workspaces remain clearly labelled simulated data.

## Important boundaries

The new event form records information entered by an authenticated analyst. It does not ingest live endpoint, network, SIEM or EDR telemetry. No external provider connector, device agent, USB control, hardware integration, malware scanner, automatic containment or autonomous response is active. The FastAPI service remains a separately deployable component and must not be described as deployed unless independently deployed and verified.

AI chat text is sent to Google Gemini only when the optional server-side key is configured; the Gemini Free Tier may use submitted content to improve Google products. Do not send credentials, production logs, private incident evidence, or personal/customer data. Voice recognition may use a browser-managed service. The assistant is advice-only and cannot execute commands, run scans, or change records. Read AI_SETUP.md for provider configuration and cost/privacy limits. Do not use this MVP to protect production infrastructure or submit real confidential evidence.

## Development

- Install with `pnpm install --frozen-lockfile`.
- Run frontend tests with `pnpm test`.
- Run TypeScript validation with `pnpm run typecheck`.
- Build with `pnpm run build`.
- Run the separate FastAPI suite from `backend/` using `PYTHONPATH=. pytest`.

Use an isolated CI database for CI secrets. Never commit database URLs, auth secrets, GEMINI_API_KEY, provider credentials, service tokens or real telemetry.
