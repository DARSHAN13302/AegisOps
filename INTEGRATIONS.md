# Integration status and prerequisites

No security integrations are configured in this version. The Integrations workspace lists adapter prerequisites only; no connector is live and no external source is contacted.

Potential authorized adapter families include endpoint telemetry (for example, Wazuh), network events (for example, Zeek or Suricata), identity/EDR providers, and trusted threat-intelligence feeds. Production adapters require provider selection, explicit operator authorization, least-privilege credentials held server-side, scoped asset selection, provenance, input validation, timeout/rate-limit behavior, audit logging, and verified health status. Never put provider secrets in browser code or demo records.
