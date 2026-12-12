# AegisOps Release Notes

## Unreleased — Account identity improvements

### Added
- Username selection during sign-up with live, debounced database availability feedback.
- Server-side username normalization, length and character validation, and reserved-name protection.
- PostgreSQL uniqueness enforcement to prevent duplicate and case-variant username claims under concurrent sign-ups.
- Sign-in with either email address or username; existing email-based accounts remain compatible.
- Shared database-backed rate limits for username availability, sign-up and sign-in.
- Automated unit tests for username policy and an explicit SQL migration for the new schema.

### Security and rollout notes
- Apply backend/migrations/003_auth_username_availability.sql before deploying this feature.
- The public availability endpoint is disabled in the production environment while self-service sign-up is disabled.
- Browser/database integration, rate-limit load behaviour and proxy-IP verification remain required before production registration is enabled.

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

## Unreleased — Cache Ledger

### Added
- Tenant- and user-scoped PostgreSQL cache-entry storage with expiry, version, hit/miss counts, last-access time and payload-size metadata.
- Read-through caching for non-sensitive dashboard summary counts with a 30-second TTL.
- Cache Ledger dashboard with metadata-only views, per-entry invalidation and expired-entry purge.
- Audit records for cache invalidation and cleanup actions.
- Migration 004, cache policy tests and operational/security documentation.

### Boundaries
- Cache values are small derived summaries, not authoritative security records or audit evidence.
- Redis/Valkey, scheduled cache cleanup, load testing and database-backed multi-tenant concurrency tests are not included in this MVP.
