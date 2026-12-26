# AegisOps Release Notes

## 0.3.0 — AI Help, Voice, and Developer Lab (feature branch)

### Added
- AegisOps Assist using the Gemini Interactions API through an authenticated server-side route. It supports security learning, SOC analyst, secure developer, and incident-response guidance roles.
- Read-only assistant configuration endpoint; GEMINI_API_KEY is never returned and is not committed.
- Stateless Gemini provider requests (store:false), bounded messages/history, request-size guard, output limit, 30-second timeout, and best-effort per-instance throttling.
- Browser speech-to-text input and browser speech-synthesis read-aloud; microphone access is allowed only for the same origin and invoked by the user.
- AI Lab with synthetic .ipynb download, Colab and Jupyter links, Gemini key setup, and local Ollama guidance.
- Read-only Integrations health page and source-controlled Documentation hub.
- Missing sidebar page handlers for Integrations and Documentation.
- Optional handoff from local input/prompt/indicator/hash analyzer results to AI Assist, sending only result metadata and not the original submitted text/file/indicator.
- Explicit event-table expand-button handler and regression tests for navigation, links, notebook and analyzer handoff.
- Black-and-white typography/surface refresh with accessible neutral controls.

### Important boundaries
- The assistant is advisory and read-only. Role presets are not independent autonomous agents; no tool calling, shell, scan, external provider action, database mutation, or containment is exposed.
- Gemini key is optional and must be configured as a server-side environment variable by the owner. Free-tier eligibility/quotas are not guaranteed; free-tier content may be used to improve Google products.
- Browser voice behavior depends on browser support and microphone permission; browser speech recognition may send audio to a browser-managed service.
- Colab/Jupyter are external services. AegisOps downloads a synthetic notebook but does not host or execute notebooks. Ollama is local setup guidance only.
- Existing SOC charts, sample alerts, and local security analyzers remain demonstrations. The persistent Operations Records workspace remains separately tenant-scoped.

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


## 0.3.0 build verification

- PR #8 GitHub Actions run #48 passed on commit `3aa59570ae5781695b2d7231e4c8d4fb34ebbcf7`: 15 helper/security/assistant tests, 13 UI-integrity tests, TypeScript typecheck, Next.js production build, and 21 FastAPI tests.
- No production deployment or merge is performed by this feature branch. Vercel Preview deployment attempts for the branch are blocked by the project's Verified Commits setting; this is a hosting-policy blocker, not a build failure.
