# Verification

Run `pnpm test` for the frontend input/prompt helpers, indicator-format validation, and CSV formula-injection checks. Run `pnpm run typecheck` for TypeScript validation and `pnpm run build` for Next.js production compilation.

The separate FastAPI suite is in `backend/tests/` and covers signed-token expiry/audience/tampering, membership rechecks, tenant-scoped paginated reads (including incidents and integration status), viewer write denial, timezone validation, and event/incident text redaction. From `backend/`, install `requirements.txt` and run `PYTHONPATH=. pytest`. Database-backed integration tests against a disposable Neon branch, full sign-up/reload/sign-out browser tests, migration rollback, rate limits, and provider correctness are still outstanding.

Passing local tests do not prove production session configuration, tenant isolation against a live database, telemetry accuracy, forensic chain of custody, or response safety. Record actual command results in the release review; do not infer passing status from a rendered dashboard.

## GitHub Actions CI

`.github/workflows/ci.yml` runs frontend tests, TypeScript validation, and the Next.js production build, alongside the isolated FastAPI test suite, on pull requests and pushes to `main` or `v0/aegisops-review`. Configure GitHub Actions secrets `CI_DATABASE_URL`, `BETTER_AUTH_SECRET`, and `AEGIS_SERVICE_TOKEN_SECRET` for the frontend build. `CI_DATABASE_URL` must refer to an isolated CI database, not production; the workflow does not apply migrations or run database-backed tests. The secrets are injected only as job environment variables and are never printed.
