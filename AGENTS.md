# AGENTS.md — AegisOps contributor instructions

## Product truth and scope

AegisOps is an early-stage, defensive-first security-operations workspace. Before changing code, read:
- `README.md`
- `ARCHITECTURE.md`
- `SECURITY.md`
- `THREAT_MODEL.md`
- `LIMITATIONS.md`
- `INTEGRATIONS.md`
- `DEPLOYMENT.md`
- `RELEASE_NOTES.md`

Preserve the documented distinction between persisted Operations Records and simulated demonstration workspaces. The Operations Records workspace supports authenticated, tenant-scoped asset, analyst-submitted security-event, and incident records, with an audit entry for successful creates.

Do not claim or implement by implication that AegisOps currently:
- ingests live SIEM, EDR, endpoint, network, USB, or threat-intelligence telemetry;
- connects an external security provider;
- performs malware scanning, endpoint control, containment, or autonomous incident response;
- provides forensic chain of custody or production-grade security monitoring;
- has an independently deployed FastAPI service unless deployment is separately verified.

Clearly label synthetic fixtures and demonstration data. Analyst-entered observations are not sensor detections.

## Security and data handling

- Treat all user input and imported metadata as untrusted.
- Enforce authorization on the server; never trust a tenant or user identifier supplied by the browser.
- Preserve tenant/user scoping on every read and write.
- Keep secrets, database URLs, auth secrets, service-token secrets, and provider credentials server-side and out of source control.
- Preserve input bounds, allowlists, timezone validation, sensitive-text redaction, and metadata allowlisting.
- Keep audit writes transactionally consistent with the corresponding record mutation where currently implemented.
- Do not add arbitrary command execution or automated response paths without explicit product requirements, threat modelling, authorization checks, and tests.
- Do not test against third-party infrastructure. Use local fixtures or systems with explicit authorization.

## Development workflow

Frontend:
1. Use the repository's pinned package manager and lockfile.
2. Install with `pnpm install --frozen-lockfile`.
3. Run `pnpm test`.
4. Run `pnpm run typecheck`.
5. Run `pnpm run build`.

Backend:
1. Work from `backend/`.
2. Run tests with `PYTHONPATH=. pytest`.
3. Do not describe the FastAPI service as deployed or connected to the web preview unless a live deployment has been independently verified.

Before changing schemas, review the existing migration history and database workflow. Avoid destructive schema changes. Never run destructive database operations against shared or production data.

## Engineering craft

- Prefer small, reviewable changes over broad rewrites.
- Add or update tests for behavior, authorization, validation, and tenant isolation.
- Keep error messages useful without leaking secrets or internal credentials.
- Update the relevant architecture, security, limitations, integration, deployment, and release documentation when behavior changes.
- Keep UI labels honest about simulated versus persisted data.
- Do not invent product metrics, customers, certifications, integrations, benchmarks, or revenue.

## Evidence and release discipline

For substantial AI-assisted work, keep a human-readable evidence record that captures the actual task/stage, tools and models actually used, reasoning-effort setting when visible, files changed, tests run, observed results, and known limitations. Do not backfill or fabricate model names, reasoning-effort settings, test results, or tool usage. Keep generated or temporary artifacts out of the product source tree unless they are intentionally part of the release.

A release or public demo must state what is implemented, what is simulated, what is not implemented, and the exact branch/commit being demonstrated.
