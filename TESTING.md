# Verification

## Frontend

- `pnpm test` runs the client-side security helper tests, persistent-record validation/redaction tests, assistant role/input/history boundary tests, and `tests/ui-integrity.test.mjs` navigation/link/assistant-handoff checks.
- `pnpm run typecheck` runs TypeScript validation.
- `pnpm run build` compiles the Next.js production application.

## Backend

The separate FastAPI suite is in `backend/tests/` and covers signed-token expiry/audience/tampering, membership rechecks, tenant-scoped paginated reads, viewer write denial, timezone validation, and event/incident text redaction. From `backend/`, install `requirements.txt` and run `PYTHONPATH=. pytest`.

## Persistent Operations Records

- All list reads are scoped to the authenticated user's active tenant and user ID.
- Record creation requires an authenticated owner/admin/analyst role.
- Asset, event and incident inputs are validated server-side.
- Event timestamps require an explicit timezone.
- Sensitive text is redacted and event metadata is allowlisted before persistence.
- Successful creates write an audit row in the same database transaction.
- The workspace loads persisted rows separately from the original simulated dashboard.

## Remaining verification

Database-backed integration tests against a disposable Neon branch, browser end-to-end tests, migration rollback, gateway rate limits, external provider correctness, live telemetry validation, and independent tenant-isolation assessment remain outstanding. Passing local tests do not prove production security or deployment readiness. Record actual CI outcomes; do not infer them from a rendered dashboard.

## GitHub Actions CI

`.github/workflows/ci.yml` runs frontend tests, TypeScript validation and the Next.js production build, alongside the isolated FastAPI test suite, on pull requests and pushes to `main` or `v0/aegisops-review`. The feature branch must be validated through a pull request or by adding the branch to the workflow trigger.


## AI help and voice feature

- lib/aegisops-assistant.test.ts covers role allowlisting, bounded message input, control-character rejection, history filtering, and untrusted-history prompt framing.
- The assistant status GET reports only key presence/model metadata; the UI must label this as configured but unverified, not as a successful provider connection. The assistant POST requires a valid Better Auth tenant context, validates request size and message shape, uses the configured server-side key, and does not expose a mutation tool.
- No live Gemini call is executed by CI because CI does not receive a real provider key. Test an enabled Preview deployment with a synthetic non-confidential question after configuring the user's own key.
- Browser voice support requires a supported browser and explicit microphone permission. Check Speak, Stop mic, Read aloud and Stop reading manually in a browser.
- AI Lab download must produce a valid .ipynb JSON notebook; Colab/Jupyter/Ollama links must open in a new tab.
- The Integrations refresh button must issue only GET requests to /api/aegis/status and /api/aegis/assistant; no external provider or persistent record is modified.


## 0.3.0 PR #8 recorded CI outcome

For commit `3aa59570ae5781695b2d7231e4c8d4fb34ebbcf7`, GitHub Actions run #48 passed all jobs: 15 helper/security/assistant tests, 13 UI-integrity tests, TypeScript typecheck, Next.js production build, and 21 FastAPI tests. Live Gemini inference and manual microphone/browser interaction checks remain pending because no Gemini API key was configured and Vercel Preview is blocked by Verified Commits.


## Latest PR #8 security hardening result

GitHub Actions run #51918431046 passed on commit `cd86523e50b8c0ff06484b5eaad15cda46b0e536`:
- Frontend helper/security/assistant suite: 17 passed.
- UI-integrity suite: 15 passed, including SELECT-only diagnostic GET context and bounded streaming assistant request checks.
- TypeScript typecheck and Next.js production build passed.
- FastAPI suite: 21 passed.

Manual hosted Preview, real Gemini inference, browser microphone, and database isolation testing remain pending.
