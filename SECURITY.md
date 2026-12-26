# Security notes

## Scope

AegisOps now has email/password authentication, server-protected pages and APIs, a personal tenant per account, and PostgreSQL-backed asset/event/alert records. This foundation is not a production cybersecurity service: the SOC dashboard, sample events, charts, input/prompt testers, and alert controls remain explicitly simulated. No network traffic is monitored, no endpoint is inspected, and no external security provider is connected. Do not enter real evidence or sensitive telemetry until the deployment and retention controls below are completed.

## Implemented safeguards

- Better Auth validates sessions on the server; development iframe cookies use `SameSite=None; Secure`, with exact trusted origins and CSRF/origin checks enabled.
- Tenant bootstrap, asset/event/alert/audit reads, and writes are scoped by authenticated `user_id` and `tenant_id`; browser-provided tenant IDs are not trusted.
- FastAPI accepts short-lived signed bearer tokens issued by the authenticated Next.js server, verifies audience/issuer/expiry/signature, and rechecks the current Better Auth session and active membership in PostgreSQL on each request, so signing out revokes API access immediately.
- SQL is parameterized. API writes validate bounded inputs, restrict writer roles, redact email/bearer/API-key patterns and sensitive metadata, deduplicate event/alert submissions, and record mutations in the audit table.
- The assistant and persistent-record POST routes use a shared streaming request-body reader with a 16 KiB cap; it rejects oversized bodies and invalid UTF-8 before JSON parsing.
- Alert transitions are limited to acknowledgement/resolution; audit rows have no update/delete API. No containment or arbitrary command execution route exists.
- Responses use no-store on the FastAPI API; Next.js configures content-type sniffing, referrer, HSTS, same-origin framing, and unused browser permissions.
- Existing local input/prompt and CSV checks remain demos; they are not authorization or monitoring controls.
- Optional Gemini calls are server-side only; the API key is read from GEMINI_API_KEY, never sent to the browser, and the status endpoint reveals only configured/not-configured plus model name.
- Assistant messages/history have strict length and role allowlists; requests use a size bound, output cap, 30-second timeout, no provider-side storage (store:false), and Cache-Control: no-store.
- Assistant system instructions explicitly mark user content as untrusted and make the feature advisory/read-only. No assistant function calling or write tools are exposed.
- The in-memory request throttle is per process and is not sufficient as the only public rate limiter. Use a shared gateway or distributed rate-limit store before multi-instance public deployment.

## Remaining controls

Public deployment still requires a rate-limiting gateway, operational alerting, key-rotation procedure, audit tamper-evidence, tested backup/recovery, a defined retention/deletion job, and a formal review of CORS and allowed origins. Provider integrations, SIEM ingestion, malware scanning, endpoint/network monitoring, evidence custody, and actual containment are not implemented. Demo UI state is not persisted or evidence.

Report suspected security issues through the repository's responsible disclosure process. Do not test against systems without explicit authorization.
