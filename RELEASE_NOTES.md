# AegisOps Release Notes

## 0.2.0 — Persistent Operations Foundation

### Added
- A dedicated authenticated Operations Records workspace.
- Tenant- and user-scoped reads for assets, security events, and incidents.
- Authenticated record creation for assets, analyst-submitted events, and incidents.
- Transactional audit records for each successful create operation.
- Server-side field validation, explicit timestamp timezone validation, text redaction, and metadata allowlisting.
- Automated tests for the shared validation and redaction helpers.

### Important boundaries
- The new event workflow records analyst-submitted information. It is not a live sensor, SIEM, EDR, network monitor, or threat-detection pipeline.
- The existing SOC dashboard, charts, alert fixtures, and demo workspaces remain simulated.
- The standalone FastAPI service remains separate and is not deployed or connected to the web preview by this release.
- Hardware/USB/edge integrations, provider adapters, automated response, evidence chain-of-custody, and production operations remain roadmap work.
