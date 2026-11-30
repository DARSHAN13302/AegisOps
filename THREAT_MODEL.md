# Threat model and trust boundaries

## Assets and trust boundaries

The current application has no server-side security data store. The primary boundary is the browser session: all records are synthetic; user-entered tester text and selected local files remain in browser memory. Next.js serves the UI, but no privileged security operation is exposed.

## Relevant risks

- Untrusted text could be misrepresented if rendered as HTML. Current components use React text rendering and a pure encoding demonstration.
- Malformed or excessively long tester input could consume resources. Inputs are capped, validation is bounded, and file hashing rejects files larger than 5 MiB.
- CSV consumers may interpret values as formulas. Export values are quoted and formula-like prefixes are neutralized.
- Users may mistake demo outputs for detections, verified telemetry, or completed response. Global and page-specific notices state the simulation boundary.
- Investigation data may be misattributed to a person. The UI separates observed facts from hypotheses and warns that technical indicators do not establish human identity.

## Out of scope / production threats

The demo has no authentication, authorization, tenant isolation, server-side rate limiting, persistence controls, CSRF-protected mutations, encrypted data store, secrets manager, connector trust model, or operational monitoring. These must be designed and tested before handling real users, telemetry, evidence, or containment actions. No testing or action against third-party infrastructure is supported.
