# Verification

Run `pnpm test` for bounded input review, prompt-rule caveats, indicator-format validation, and CSV formula-injection tests. Run `pnpm typecheck` for TypeScript validation and `pnpm build` for the production compilation check.

The tests cover local pure functions only. They do not prove authentication, authorization, tenant isolation, provider integration, telemetry accuracy, forensic chain of custody, or production response safety. Record actual command results in the release review; do not infer passing status from a rendered dashboard.
