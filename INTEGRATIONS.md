# Integration status and prerequisites

Neon is connected for Better Auth and PostgreSQL persistence. Next.js exposes authenticated tenant-scoped reads and a short-lived token endpoint. A standalone FastAPI service is present in `backend/` and can use the same Neon database; it is not deployed or connected to the preview by this source change. Its cross-origin API requires the same `BETTER_AUTH_SECRET` as the web app plus exact `AEGIS_TRUSTED_ORIGINS` on the service.

No external security provider is configured. The Integrations workspace remains a list of adapter prerequisites; no SIEM, EDR, identity source, network sensor, or threat-intelligence feed is contacted. Potential authorized adapters require provider selection, explicit operator authorization, least-privilege server-side credentials, scoped assets, provenance, validation, timeouts/rate limits, audit logging, and verified health status. Never put provider secrets in browser code or demo records.
