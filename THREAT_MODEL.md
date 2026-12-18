# Threat model and trust boundaries

## Product context

AegisOps is an early-stage defensive-first security-operations workspace. Release 0.2.0 includes authenticated, tenant/user-scoped persistent Operations Records for assets, analyst-submitted security events, and incidents. Successful record creation writes an audit entry in the same database transaction.

The SOC dashboard, sample alerts, seeded event fixtures, charts, and browser-only demonstration tools remain simulated. Analyst-submitted observations are not live sensor detections.

## Assets and security objectives

- Account credentials, authenticated sessions, and service-token signing material.
- Tenant membership and authorization boundaries.
- Asset, security-event, incident, alert, integration-status, and audit records.
- Integrity, confidentiality, and correct attribution of operator-submitted records.
- Availability and correctness of the web application and supporting database.

Security objectives:
- Prevent cross-user and cross-tenant access.
- Prevent unauthorized record creation or status changes.
- Avoid storing secrets or unnecessary sensitive content in records.
- Preserve traceability for supported mutations.
- Avoid presenting synthetic data as verified telemetry or completed response.

## Trust boundaries

1. Browser to Next.js: browser input is untrusted; authentication and authorization are enforced server-side.
2. Next.js to Neon/PostgreSQL: database access is server-side; tenant and user constraints must be applied on every relevant query.
3. Next.js to the separate FastAPI source service: short-lived signed service tokens are validated by the service, and current session and active tenant membership are rechecked. The FastAPI service is not deployed or connected to the web preview by release 0.2.0.
4. Analyst-submitted data: user-entered observations and metadata must be validated, bounded, redacted where appropriate, and treated as unverified input.
5. Simulated workspaces: fixtures, charts, and browser-only demonstrations are not authoritative security telemetry.

## Current mitigations

- Better Auth session validation on protected server routes.
- Tenant/user-scoped data access; browser-supplied tenant identifiers are not trusted.
- Short-lived signed service tokens for the separate FastAPI component, with issuer/audience/expiry/signature checks and membership rechecks.
- Parameterized SQL through the database layer.
- Bounded input validation, severity/status allowlists, timestamp timezone validation, sensitive-text redaction, and metadata allowlisting.
- Transactional audit writes for Operations Records create operations.
- Alert transitions are constrained to acknowledgement/resolution in the implemented path; audit records do not expose update/delete APIs.
- Global and page-level notices distinguish simulated demonstrations from persisted records.

## Threats requiring further work

- Brute force, account abuse, session theft, and account recovery abuse.
- Cross-tenant authorization regressions and insecure direct object references.
- Database exposure, backup leakage, and improper retention/deletion.
- Service-token compromise, key rotation, and secret leakage.
- API abuse and denial of service; a public rate-limiting gateway is still required.
- Audit tampering and insufficient evidence of append-only integrity.
- Misleading or unsafe actions if future integrations or response automation are added.
- Inaccurate operator attribution or treating indicators as proof of human identity.

## Not implemented or not independently verified

- Live SIEM, EDR, endpoint, network, identity-provider, or threat-intelligence ingestion.
- External security-provider integrations.
- Endpoint agents, USB/device-control agents, edge collectors, or embedded firmware.
- Malware scanning, automatic containment, arbitrary command execution, or autonomous response.
- Forensic evidence chain of custody.
- Audit tamper-evidence, production rate limiting, tested backup/recovery, automated retention/deletion, and formal key-rotation operations.
- Independent penetration testing, formal certification, or production tenant-isolation assessment.
- Deployment and production connectivity of the standalone FastAPI service.

## Safe-use boundary

Do not use this early-stage MVP to protect or respond to real infrastructure. Do not submit confidential incident evidence or real sensitive telemetry. Do not test systems without explicit authorization. Before production use, complete an independent security review, validate tenant isolation, add operational controls, and test backup/recovery, retention, key rotation, monitoring, and incident support.
