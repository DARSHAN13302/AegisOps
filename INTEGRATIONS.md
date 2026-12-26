# Integration status and prerequisites

Neon is connected for Better Auth and PostgreSQL persistence. Next.js exposes authenticated tenant-scoped reads and a short-lived API token endpoint. The standalone FastAPI service in `backend/` exposes paginated tenant-scoped asset, event, alert, incident, integration-status, and audit reads, plus audited asset/event/alert/incident writes and incident/alert status transitions. Incident containment status is planning-only; no response action is executed. The API service is not deployed or connected to the preview by this source change. Its cross-origin API requires the web app's `AEGIS_SERVICE_TOKEN_SECRET` for short-lived token signing, rechecks the Better Auth session and active tenant membership on every request, and requires exact `AEGIS_TRUSTED_ORIGINS` on the service. Integration status responses intentionally omit the database `details` field to avoid exposing provider configuration or secrets.

No external security provider is configured. The Integrations workspace remains a list of adapter prerequisites; no SIEM, EDR, identity source, network sensor, or threat-intelligence feed is contacted. Potential authorized adapters require provider selection, explicit operator authorization, least-privilege server-side credentials, scoped assets, provenance, validation, timeouts/rate limits, audit logging, and verified health status. Never put provider secrets in browser code or demo records.


## Optional assistant and notebook tools (0.3.0 feature branch)

- Gemini: optional server-side text assistant through POST /api/aegis/assistant; read-only configuration status through GET /api/aegis/assistant. Model default: gemini-3.5-flash-lite; provider requests are stateless (store=false). No provider key is stored in source.
- Browser voice: speech recognition and speech synthesis are browser APIs, not a dedicated AegisOps voice model.
- Google Colab and Jupyter: external notebook services; AegisOps downloads a synthetic notebook but does not host or execute it.
- Ollama: setup guidance for local inference only. No direct Ollama connection is configured in the web app.
- The four assistant modes are advisory prompt roles, not autonomous agents and not connected to external security systems.
