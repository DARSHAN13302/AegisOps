# Security verification report

## Checks executed

- `pnpm test` — passed: 5 unit tests covering Unicode normalization, bounded/control-character input checks, prompt-rule caveats, CSV formula neutralization, and indicator-format validation.
- `pnpm run typecheck` — passed with strict TypeScript settings; Next.js build errors are no longer ignored.
- `pnpm run build` — passed; the Next.js app compiled and prerendered the `/` route.
- Browser smoke checks — desktop at 1208×638 and mobile at 390×844. Confirmed the 22 workspace destinations are present, indicator review requires explicit scope confirmation and performs no network lookup, an authorized format check updates local state, the incident demo advances stages, a demo rule action appears in Audit Logs with correlation metadata, and safe sample input is rendered and reported without execution.
- `git diff --check` — passed.

## Implemented code safeguards

The local validators are bounded and deterministic; React renders user content as text; CSV export neutralizes spreadsheet formula prefixes; selected sample files are hashed locally with a 5 MiB ceiling and are not uploaded; the app config adds baseline response headers. These checks do not establish production security.

## Not verified / outstanding

No independent dependency vulnerability assessment, penetration test, deployed-header review, authorization/tenant-isolation assessment, provider integration test, backup/recovery exercise, or formal OWASP/NIST/ISO/SOC 2 assessment was executed. The Next.js app has authentication and persisted tenant-scoped Operations Records, but no live SIEM/EDR/endpoint ingestion, external threat enrichment, evidence chain-of-custody, or containment action. The separate FastAPI source service is not deployed or connected. The application is not production-ready for security operations.


## 0.3.0 AI Help, Voice, and UI-integrity PR validation (26 December 2026)

- Branch: `feature/ai-help-voice-assistant`
- Pull request: [#8 — AI help, voice assistant, notebooks and UI refresh](https://github.com/DARSHAN13302/AegisOps/pull/8) (draft; not merged).
- Verified commit: `c64e4975717734d47fa1ae5c5ac6d6ce561f83cc`
- GitHub Actions: [run #28](https://github.com/DARSHAN13302/AegisOps/actions/runs/51917163833) — all jobs passed.
- Frontend `pnpm test`: 14 tests passed (security helpers, persistent-record checks, assistant message/role bounds) plus 6 UI-integrity tests passed (sidebar rendering, safe external links, analyzer handoff privacy, event expand control, notebook callback, and GET-only integration checks).
- `pnpm run typecheck`: passed.
- `pnpm run build`: passed; Next.js compiled successfully.
- FastAPI: 21 tests passed.
- No live Gemini request was attempted because no real `GEMINI_API_KEY` was supplied to CI. The key status endpoint verifies secret presence only, not provider validity or successful inference.
- External targets were opened independently: Colab, Jupyter Try, AI Studio API key entry (which redirects to Google sign-in), and Ollama download. This validates the target pages resolve, not the actual signed-in AegisOps browser click-through or account-gated action.
- No signed-in Vercel Preview visual/browser run, microphone permission test, live Gemini inference, or end-to-end database integration test was performed.

The CI result validates source correctness and the documented test scope only. It is not a production security assessment or a deployment verification.


## 0.3.0 feature-branch CI verification

On 26 December 2026, GitHub Actions run [#48](https://github.com/DARSHAN13302/AegisOps/actions/runs/51918069738) passed for commit `3aa59570ae5781695b2d7231e4c8d4fb34ebbcf7`:
- 15 frontend helper, security, and assistant tests passed.
- 13 static UI-integrity checks passed, covering route/page mapping, safe external-link attributes, analyzer handlers, AI handoffs, event details, notebook download, GET-only integration status, browser voice configuration, monochrome styling, download-anchor behavior, and server-side/stateless Gemini configuration.
- TypeScript typecheck and Next.js production build passed.
- FastAPI suite: 21 tests passed.

These are CI/static/build results. They do not replace manual authenticated browser QA, a live Gemini request, cross-tenant database testing, or an independent penetration test. The Vercel Preview deployment is blocked by the project's Verified Commits protection, so the new feature branch has not been browser-tested in a hosted Preview.


## Latest 0.3.0 security-hardening CI verification

- Verified commit: `cd86523e50b8c0ff06484b5eaad15cda46b0e536`
- GitHub Actions: [run #51918431046](https://github.com/DARSHAN13302/AegisOps/actions/runs/51918431046) — all frontend and FastAPI jobs succeeded.
- Frontend helper/security/assistant suite: 17 passed, 0 failed.
- UI-integrity suite: 15 passed, 0 failed.
- TypeScript typecheck: passed.
- Next.js production build: passed; Next.js compiled successfully.
- FastAPI suite: 21 passed.
- New read-only guarantee: both `GET /api/aegis/status` and `GET /api/aegis/assistant` resolve an existing tenant through a SELECT-only helper. The helper contains no insert, update, delete or transaction operation. First-visit tenant bootstrap remains in the authenticated application/POST flow.
- New request hardening: assistant POST uses a streaming 16 KB body reader, rejects oversized and invalid UTF-8 bodies, and no longer buffers an unbounded `request.text()`. The per-instance throttle now caps its in-memory key count.
- No live Gemini inference, authenticated Vercel Preview click-through, microphone permission run, or production deployment is claimed. The Gemini key remains unconfigured in CI.

This is a code/build regression result. It is not an independent penetration test or a full database-backed integration test.



## 0.3.0 threat-research and request-hardening update (26 December 2026)

- Added [2026 Cybersecurity Threat Model and Defensive Roadmap](docs/THREAT_MODEL_AND_DEFENSIVE_ROADMAP_2026.md), covering historical evolution, current evidence, cross-domain threats, frameworks, detection methods, future scenarios, the AegisOps reference architecture and a prioritized backlog.
- Added `lib/server/request-body.ts`, a reusable streaming body parser with byte limits, invalid UTF-8 rejection and stream cancellation on overflow.
- Applied a 16 KiB streaming limit to `POST /api/aegis/records`; assistant POST now imports the same shared helper.
- The existing CI run [#51919271643](https://github.com/DARSHAN13302/AegisOps/actions/runs/51919271643) passed for the records hardening commit `6d833eb7924536fa8104a6ea61de26a556cde8e2`: frontend install/tests, TypeScript check, Next.js build and FastAPI tests all succeeded.
- Added Dependabot update configuration for npm, pip and GitHub Actions, plus a CodeQL workflow for TypeScript/JavaScript and Python. These files are in this feature branch; they have not yet run or become active on the default branch. Repository security settings and alerts remain to be verified after merge.
- The latest docs/config-only commits are later than the CI-tested code commit. No application source code changed after that green run.
- This does not establish independent penetration-test results, cross-tenant DB isolation, live endpoint collection, production security readiness or hosted Preview QA. The Preview remains blocked by Verified Commits protection; no production deployment or merge was performed.
