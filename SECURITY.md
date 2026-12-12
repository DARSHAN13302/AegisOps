# Security notes

## Scope

AegisOps now has email/password authentication, server-protected pages and APIs, a personal tenant per account, and PostgreSQL-backed asset/event/alert records. This foundation is not a production cybersecurity service: the SOC dashboard, sample events, charts, input/prompt testers, and alert controls remain explicitly simulated. No network traffic is monitored, no endpoint is inspected, and no external security provider is connected. Do not enter real evidence or sensitive telemetry until the deployment and retention controls below are completed.

## Implemented safeguards

- Better Auth validates sessions on the server; development iframe cookies use SameSite=None; Secure, with exact trusted origins and CSRF/origin checks enabled.
- The username plugin normalizes usernames to lowercase and applies server-side length, character-set and reserved-name validation.
- A PostgreSQL unique index enforces username uniqueness independently of the client availability check, preventing duplicate claims during concurrent sign-ups.
- Username availability checks are debounced in the browser and protected by Better Auth rate limits stored in PostgreSQL. Registration and username-availability checks are disabled on the production deployment while production self-service registration remains disabled.
- Tenant bootstrap, asset/event/alert/audit reads, and writes are scoped by authenticated user_id and tenant_id; browser-provided tenant IDs are not trusted.
- FastAPI accepts short-lived signed bearer tokens issued by the authenticated Next.js server, verifies audience/issuer/expiry/signature, and rechecks the current Better Auth session and active membership in PostgreSQL on each request, so signing out revokes API access immediately.
- SQL is parameterized. API writes validate bounded inputs, restrict writer roles, redact email/bearer/API-key patterns and sensitive metadata, deduplicate event/alert submissions, and record mutations in the audit table.
- Alert transitions are limited to acknowledgement/resolution; audit rows have no update/delete API. No containment or arbitrary command execution route exists.
- Responses use no-store on the FastAPI API; Next.js configures content-type sniffing, referrer, HSTS, same-origin framing, and unused browser permissions.
- Existing local input/prompt and CSV checks remain demos; they are not authorization or monitoring controls.

## Remaining controls

The rate limiter's client-IP identity depends on correctly configured reverse-proxy headers. Verify the actual production proxy chain and trusted headers before public registration is enabled. Public deployment still requires operational alerting, key-rotation procedure, audit tamper-evidence, tested backup/recovery, a defined retention/deletion job, and a formal review of CORS and allowed origins. Provider integrations, SIEM ingestion, malware scanning, endpoint/network monitoring, evidence custody, and actual containment are not implemented. Demo UI state is not persisted or evidence.

Report suspected security issues through the repository's responsible disclosure process. Do not test against systems without explicit authorization.

## Cache Ledger safeguards

- Cache entries are isolated by authenticated tenant ID and user ID; browser-supplied scope values are never accepted.
- The initial cached payload contains only dashboard counts. Credentials, sessions, tokens, raw security events, personal data and forensic content are prohibited cache values.
- The Cache Ledger API exposes cache metadata only, not cached payloads. Only owners/admins can invalidate entries or purge expired entries.
- Expiry is checked on every read. Invalidation and expiry purge are recorded in the durable audit ledger; cache data is disposable and is not evidence.
- The MVP stores small values in PostgreSQL. It is not a dedicated high-throughput cache service; a Redis/Valkey tier requires separate design and testing.
