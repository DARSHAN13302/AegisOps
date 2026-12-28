# AegisOps release checklist

Use this checklist for every versioned release. Mark an item complete only after performing it and retaining the result in the pull request or release record.

## Scope and review

- [ ] Release scope and target version are agreed.
- [ ] All included changes are merged through reviewed pull requests.
- [ ] Complete diff reviewed; no unrelated or generated files included.
- [ ] No secrets, credentials, local environment files, customer data, or private evidence included.
- [ ] Dependencies and lockfile changes reviewed.

## Engineering verification

- [ ] `pnpm test` passes.
- [ ] `pnpm typecheck` passes.
- [ ] `pnpm build` passes.
- [ ] Backend test suite passes, when backend code is affected.
- [ ] Database migrations are tested against a disposable database, when applicable.
- [ ] Relevant regression and authorization tests pass.
- [ ] Critical browser flows are smoke-tested against the candidate build.
- [ ] CI results are green for the exact release commit.

## Security and privacy

- [ ] Threat model and abuse cases reviewed for security-sensitive changes.
- [ ] Server-side authorization and tenant boundaries verified.
- [ ] Input validation, rate limits, expiry, replay protection, and error handling reviewed where relevant.
- [ ] Sensitive values are never written to logs, client bundles, URLs, or audit metadata.
- [ ] Audit events and privacy/retention implications reviewed.
- [ ] Known security limitations are documented; no unsupported security guarantees are claimed.

## Authentication / MFA-specific checks

Complete these when a release changes MFA/TFA, login, sessions, recovery, or identity:

- [ ] MFA enrollment requires authenticated, recent-session confirmation as designed.
- [ ] TOTP secrets are protected at rest and never returned after enrollment.
- [ ] Verification rejects invalid, expired, and replayed codes.
- [ ] Challenge attempts are rate-limited and safely expired.
- [ ] Recovery codes are high entropy, one-time use, stored only as secure verifiers, and regenerated safely.
- [ ] MFA disablement and factor replacement require appropriate re-authentication.
- [ ] Session issuance, revocation, new-device, and account-recovery flows are tested.
- [ ] Audit events do not contain passwords, TOTP seeds, recovery codes, or raw authentication tokens.

## Documentation and release record

- [ ] `CHANGELOG.md` contains accurate user-facing changes.
- [ ] `package.json` version matches the intended release.
- [ ] Architecture, security, privacy, testing, deployment, and migration docs are updated where affected.
- [ ] Known limitations and operator actions are documented.
- [ ] Rollback plan and migration compatibility notes are included.
- [ ] Annotated Git tag `vX.Y.Z` points to the verified release commit.
- [ ] GitHub Release notes identify the exact tag and commit.
- [ ] Deployment is verified against the same release commit.

## Release record

For each release, record:

- Version and tag:
- Release commit:
- Pull requests included:
- CI run links:
- Test results:
- Database migration(s):
- Deployment URL/environment:
- Smoke-test result:
- Known limitations:
- Rollback steps:
- Release date and maintainer:
