# Verification

## Frontend

- pnpm test runs the client-side security helper tests, persistent-record validation/redaction tests, and username-policy tests.
- pnpm run typecheck runs TypeScript validation.
- pnpm run build compiles the Next.js production application.

## Username availability and authentication

Before database-backed tests, apply backend/migrations/003_auth_username_availability.sql to an isolated test database.

Manual browser checks:
1. Enter a valid unused username and confirm the form reports it as available after the short debounce.
2. Enter an existing username and confirm the form reports it as unavailable and disables account creation.
3. Try the same username with different letter casing and confirm the duplicate is still detected.
4. Try a reserved name or unsupported character and confirm no availability request is needed and account creation remains disabled.
5. Create an account, sign out, then sign in using the username and password.
6. Confirm an account created before this migration can still sign in using its email address.
7. Submit duplicate sign-ups concurrently in an isolated test database; the unique index must allow no more than one account to claim the canonical username.
8. Exceed the configured endpoint limits and confirm the server returns HTTP 429 with a retry hint.
9. Verify that the username-availability endpoint is not exposed on the production deployment where self-service registration is disabled.

Automated username-policy tests cover normalization, allowed characters, length bounds, period placement, and reserved names. Browser/database integration, rate-limit load behaviour and production proxy-IP validation still require environment-backed verification.

## Backend

The separate FastAPI suite is in backend/tests/ and covers signed-token expiry/audience/tampering, membership rechecks, tenant-scoped paginated reads, viewer write denial, timezone validation, and event/incident text redaction. From backend/ run PYTHONPATH=. pytest.

## Persistent Operations Records

- All list reads are scoped to the authenticated user's active tenant and user ID.
- Record creation requires an authenticated owner/admin/analyst role.
- Asset, event and incident inputs are validated server-side.
- Event timestamps require an explicit timezone.
- Sensitive text is redacted and event metadata is allowlisted before persistence.
- Successful creates write an audit row in the same database transaction.
- The workspace loads persisted rows separately from the original simulated dashboard.

## Remaining verification

Database-backed integration tests against a disposable Neon branch, browser end-to-end tests, migration rollback, proxy-aware rate-limit validation, external provider correctness, live telemetry validation, and independent tenant-isolation assessment remain outstanding. Passing local tests do not prove production security or deployment readiness. Record actual command results in the release review; do not infer them from a rendered dashboard.

## GitHub Actions CI

.github/workflows/ci.yml runs frontend tests, TypeScript validation and the Next.js production build, alongside the isolated FastAPI test suite, on pull requests and configured pushes. A successful build does not apply migration 003 or verify a live Neon database; keep database integration checks separate and use an isolated test database.

## Cache Ledger verification

Apply `backend/migrations/004_aegis_cache_ledger.sql` to an isolated database before exercising the cache API. Verify: first dashboard load creates one scoped `dashboard/summary:v1` entry; a repeat load increments its hit count; a new Operations Records write invalidates that summary; expiry is treated as a miss; one tenant/user cannot read or invalidate another tenant/user's keys; invalidation and expiry purge create audit records; viewer/analyst roles cannot manage cache entries; the UI/API never expose cached values; and values over 64 KiB or TTLs over one hour are rejected. Unit tests cover namespace/key validation, TTL and serialized-value size bounds. Load tests and scheduled-cleanup tests remain outstanding.
