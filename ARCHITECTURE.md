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


## Optional AI help and notebook workspace

The authenticated /api/aegis/assistant route exposes a GET configuration endpoint that returns only whether a Gemini key is configured, the selected model, and stateless/advisory metadata; it never returns the key. Its POST route validates a bounded message, allowlisted assistant role, and bounded history; calls the Gemini Interactions API server-side with store=false; and returns text only. A per-process request throttle is best-effort and must be replaced by a shared gateway limiter before multi-instance public use.

The UI provides four role-configured defensive guidance modes (security learning, SOC analyst, secure developer, incident response). These are prompt presets on one stateless model route, not independent autonomous agents. No tool/function execution, browser automation, shell, scan, endpoint access, provider action, containment, or database mutation is available to the assistant.

Voice input uses browser speech recognition where available; response read-aloud uses browser speech synthesis. The AI Lab downloads an offline-first synthetic .ipynb notebook and links to external Colab/Jupyter/local Ollama tools. AegisOps does not host or execute notebook code.
