# Security notes

## Scope

AegisOps is currently a frontend demonstration. It does not authenticate users, protect production assets, monitor network traffic, inspect endpoints, or execute response actions. All events, assets, integrations, rules, and status indicators are clearly illustrative. Never enter real credentials, confidential data, or evidence into the demo.

## Implemented safeguards

- React renders user-provided text as text; no dynamic HTML execution is used.
- The local input tester applies bounded length, control-character, markup, and script-indicator checks and shows escaped text.
- Prompt checks are deterministic pattern indicators only; they are not a security guarantee or probability score.
- CSV export quotes fields and neutralizes spreadsheet formula prefixes.
- Indicator checks validate a small set of formats locally and do not query or contact the submitted infrastructure.
- The forensic sample hash is calculated in-browser for files up to 5 MiB; no upload occurs and the result is not proof of custody.
- Response headers configure content-type sniffing, referrer, HSTS, same-origin framing, and unused browser permissions.

## Not implemented

Authentication, server-side authorization, tenant isolation, persistent audit integrity, encryption/key management, rate limiting, malware scanning, telemetry ingestion, provider integrations, and actual containment are not implemented. Do not treat browser UI state as access control or evidence.

Report suspected security issues through the repository's responsible disclosure process. Do not test against systems without explicit authorization.
