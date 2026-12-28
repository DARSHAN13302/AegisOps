# Versioning and release workflow

## Source of truth

The application version is the `version` field in the root `package.json`. Git tags and GitHub Releases record shipped versions. A branch name, milestone, deployment URL, or planned feature version is not proof that a release has shipped.

The current `main` branch reports package version `0.1.0`. This is the repository's current development baseline, not a published GitHub Release. Do not create or advertise a release tag until the release checklist has been completed.

## Version format

Use Semantic Versioning: `MAJOR.MINOR.PATCH`.

- **PATCH**: backward-compatible bug fixes, dependency/security patches, and documentation-only corrections that accompany a patch release. Example: `0.1.0` → `0.1.1`.
- **MINOR**: backward-compatible user-facing functionality, such as a completed MFA/TOTP capability. Example: `0.1.1` → `0.2.0`.
- **MAJOR**: incompatible changes to supported user workflows, public APIs, data formats, or deployment contracts. Example: `0.9.0` → `1.0.0` when the product's documented stability criteria are met.

While the product is below `1.0.0`, versions are pre-1.0 development releases. Treat each release as potentially subject to change and document compatibility or migration implications. Do not describe the software as production-ready solely because it has a version number.

## Branch policy

- `main`: integration baseline; changes should arrive through reviewed pull requests.
- `feature/<short-scope>`: one feature or cohesive feature slice, for example `feature/mfa-totp` or `feature/session-security`.
- `fix/<short-scope>`: a focused defect correction.
- `security/<short-scope>`: a security remediation or hardening change.
- `chore/<short-scope>`: tooling, documentation, CI, or maintenance work.
- `release/vX.Y.Z`: optional stabilization branch when several release candidates need coordinated validation.

Do not put credentials, environment files, user data, production telemetry, or private security evidence in commits. Never commit `.env.local`, private keys, tokens, session cookies, database URLs, or generated secret files.

## Commit and pull request conventions

Prefer Conventional Commit subjects:

- `feat: add TOTP enrollment flow`
- `fix: reject expired MFA challenges`
- `security: bind recovery codes to account state`
- `test: cover MFA replay prevention`
- `docs: document MFA recovery procedure`

Keep pull requests focused. Each feature PR should state its scope, user-visible behavior, data/schema changes, security considerations, tests run, deployment requirements, and rollback plan. Link related issues and include screenshots only when they help review UI behavior.

## Feature delivery gates

A feature is not complete merely because its UI exists. For authentication and account-security features such as MFA/TFA, require:

1. A reviewed threat model and abuse cases.
2. Server-side enforcement; client-side UI state must never be the security boundary.
3. Secure enrollment, verification, disablement, recovery, and account-change flows as applicable.
4. Rate limiting, expiry, replay prevention, audit events, and safe secret handling.
5. Tests for success, failure, authorization boundaries, concurrency, and recovery paths.
6. Updated architecture, security, privacy, testing, and operational documentation.
7. Verified database migration and rollback behavior where schema changes are needed.

Do not claim an MFA method is implemented until its end-to-end server-side controls and tests exist.

## Release procedure

1. Start from an up-to-date `main` and develop in a dedicated branch.
2. Run the relevant frontend, backend, type, build, migration, and security tests. Record actual results; never mark an unrun check as passed.
3. Open a pull request and review the complete diff, dependency changes, and secret-scanning results.
4. Merge only after required checks and reviews pass.
5. Update the root `package.json` version and `CHANGELOG.md` in the release commit/PR.
6. Create an annotated Git tag named `vX.Y.Z` on the exact release commit.
7. Publish a GitHub Release for that tag with user-facing changes, migration/deployment notes, known limitations, and test evidence.
8. Verify the deployed commit/version and smoke-test authentication, tenant isolation, and critical user flows.
9. Record any rollback or post-release fix as a new change; never move an already-published tag to different code.

## Database and compatibility policy

- Keep schema migrations ordered and immutable after application to a shared environment.
- Prefer additive, backward-compatible migrations and expand/contract changes for renamed or removed data.
- Test migrations against a disposable database and document backup and rollback requirements.
- Do not run production migrations automatically during normal application startup.
- Coordinate backend/API and frontend changes so deployed versions remain compatible during rollout.

## Existing branch names

A branch such as `feature/persisted-operations-v0.2.0` indicates development intent only. It does not establish that `v0.2.0` has been released. The package version, merged commit, tag, release notes, CI evidence, and deployment must agree before a release is announced.
