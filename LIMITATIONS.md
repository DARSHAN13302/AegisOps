# Limitations and production-readiness gaps

AegisOps 0.2.0 is an MVP development release, not a production cybersecurity service.

## Implemented foundations

- Better Auth email/password sessions and server-protected pages.
- Per-user personal tenant, Neon/PostgreSQL persistence and tenant/user-scoped records.
- Persistent asset, security-event, incident, alert and audit data models.
- Authenticated Next.js read routes and an Operations Records workspace for persistent asset, analyst-submitted event and incident creation.
- Transactional audit records for Operations Records creates.
- A separate FastAPI source service with signed-token authorization, membership rechecks, selected audited writes and tests.

## Not implemented / not verified

- The existing SOC charts, sample alerts, seeded events and local tester workspaces remain synthetic.
- The new event form records analyst-submitted observations; it does not receive live sensor or SIEM events.
- No SIEM, EDR, identity provider, network sensor, threat-intelligence feed or cloud security provider is connected.
- The FastAPI service is not deployed or wired into the web preview by this release.
- No endpoint agent, USB/device-control agent, hardware integration, edge collector or embedded firmware exists.
- No automated containment, arbitrary command execution, malware scanning or autonomous response exists.
- No tamper-evident audit chain, automated retention/deletion, built-in public API rate limiter, production key rotation, or tested backup/recovery is delivered.
- No independent penetration test, formal certification, or production tenant-isolation assessment has been completed.

Do not use this prototype to protect or respond to real infrastructure. Local builds and unit tests are not evidence of live monitoring, forensic chain of custody or response safety.
