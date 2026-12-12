# Threat model and trust boundaries

## Assets and trust boundaries

AegisOps processes account credentials and profile identifiers through Better Auth, tenant-scoped operations records through Next.js and Neon/PostgreSQL, and signed short-lived service tokens for the optional FastAPI service. The browser is untrusted. The database and server-side application code are trusted components, subject to deployment and access-control review.

The SOC dashboard, sample alerts, charts and demonstration workspaces remain synthetic. Analyst-submitted operation records are persisted but are not live sensor, SIEM or EDR telemetry.

## Relevant threats and controls

- **Username enumeration:** an availability endpoint can reveal whether a name is registered. It returns only an availability boolean, is rate limited with shared database counters, and is disabled on the production deployment while public registration is disabled. Do not expose associated profile information.
- **Duplicate or case-variant claims:** usernames are normalized to lowercase, validated on the server and protected by a PostgreSQL unique index. The database index is authoritative when concurrent requests race.
- **Username squatting and reserved names:** privileged or platform-reserved identifiers are blocked. This is a namespace hygiene measure, not proof that an account represents a person or organization.
- **Credential guessing and automated registration:** Better Auth endpoint limits are configured for username checks, sign-up and sign-in. Confirm the trusted proxy/client-IP header chain for the actual deployment; rate limits are only as reliable as their client identity source.
- **Cross-tenant access:** Next.js APIs derive tenant context from the authenticated server session and scope records by user and tenant. FastAPI rechecks the active session and tenant membership.
- **Sensitive-data exposure:** passwords, tokens, provider secrets and confidential evidence must not be entered into demonstration records. Mutations use validation, redaction and audit records.

## Remaining gaps

The username availability route and browser flow have not been independently penetration tested. Automated browser/database concurrency tests, proxy-IP spoofing tests, rate-limit load tests, backup/restore, retention/deletion, production key rotation and audit tamper-evidence remain outstanding. No independent penetration test or formal certification has been completed.

Do not use this prototype to protect or respond to production infrastructure. Do not test against systems without explicit authorization.

- **Cross-tenant cache leakage:** cache keys include the authenticated tenant and user IDs in every read/write/delete predicate; browser-supplied scope is ignored. The UI lists metadata only.
- **Stale cache data:** every read checks `expires_at`; dashboard summaries expire after 30 seconds and are invalidated after Operations Records writes. The cache is never an authoritative source of security events or incident evidence.
- **Cache poisoning / resource exhaustion:** namespaces and keys are allowlisted, serialized values are capped at 64 KiB, and TTL is limited to one hour. Only server-controlled code writes cache values in this MVP.
- **Unauthorized invalidation:** only workspace owners/admins can use management actions; each mutation is recorded in the durable audit table.
