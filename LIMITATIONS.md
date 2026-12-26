# Limitations and production-readiness gaps

AegisOps 0.3.0 is an unmerged feature-branch development release built on the 0.2.0 persistent-operations foundation, not a production cybersecurity service.

## Implemented foundations

- Better Auth email/password sessions and server-protected pages.
- Per-user personal tenant, Neon/PostgreSQL persistence and tenant/user-scoped records.
- Persistent asset, security-event, incident, alert and audit data models.
- Authenticated Next.js read routes and an Operations Records workspace for persistent asset, analyst-submitted event and incident creation.
- Transactional audit records for Operations Records creates.
- A separate FastAPI source service with signed-token authorization, membership rechecks, selected audited writes and tests.

## Added in the 0.3.0 feature branch

- Optional Gemini 3.1 Flash-Lite assistant route with server-side key handling, stateless provider requests, bounded messages/history, output limit, read-only status endpoint, and a best-effort per-process rate limit.
- Four guidance roles; browser speech input and read-aloud; no autonomous tool calls.
- AI Lab with downloadable synthetic notebook, links to Colab/Jupyter, and setup guidance for Gemini and local Ollama.
- Integrations page and Documentation hub; missing Integrations/Documentation sidebar page renderers have been added.
- Black-and-white interface refresh.

## Not implemented / not verified

- The existing SOC charts, sample alerts, seeded events and local tester workspaces remain synthetic.
- The new event form records analyst-submitted observations; it does not receive live sensor or SIEM events.
- No SIEM, EDR, identity provider, network sensor, threat-intelligence feed or cloud security provider is connected.
- The FastAPI service is not deployed or wired into the web preview by this release.
- No endpoint agent, USB/device-control agent, hardware integration, edge collector or embedded firmware exists.
- No automated containment, arbitrary command execution, malware scanning or autonomous response exists.
- No tamper-evident audit chain, automated retention/deletion, built-in public API rate limiter, production key rotation, or tested backup/recovery is delivered.
- No independent penetration test, formal certification, or production tenant-isolation assessment has been completed.
- Gemini API is optional and requires an eligible external API project/key; no key is committed and successful live inference is not verified without the user's configured secret. Free Tier quotas and project eligibility are not guaranteed; free-tier content may be used to improve provider products.
- AI personas are read-only prompt presets, not autonomous agents. No function calling, agent tools, shell, web automation, scanning, or response execution is wired.
- Voice input depends on browser SpeechRecognition and microphone permissions; speech recognition may process audio through a browser-managed service. Read-aloud uses browser speech synthesis.
- Colab/Jupyter are external notebook services; AegisOps only creates a downloadable sample notebook and does not host or execute it. Ollama is guidance-only and is not connected to the web app.
- Assistant request throttling is in-memory per app instance, not distributed. A shared rate-limit service/gateway is required for multi-instance deployment.

Do not use this prototype to protect or respond to real infrastructure. Local builds and unit tests are not evidence of live monitoring, forensic chain of custody or response safety.
