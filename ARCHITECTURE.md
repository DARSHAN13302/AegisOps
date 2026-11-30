# AegisOps architecture

## Current implementation

The application is a Next.js App Router frontend. `app/page.tsx` renders the AegisOps client workspace; the existing security overview, alerts, input/prompt testers, audit log, and analytics are preserved in `components/aegis-ops.tsx`. Additional workspaces are rendered by `components/aegisops-workspace.tsx` using typed synthetic records from `lib/aegisops-modules.ts`. Deterministic validation and export helpers live in `lib/aegisops-security.ts`.

## Data flow

All current operational data is synthetic and held in React state or immutable demo fixtures. UI actions may add an in-session demonstration audit event. Files selected in Digital Forensics are read in the browser solely to calculate a SHA-256 digest; they are not uploaded or persisted. Indicator validation checks format only and makes no network request.

There is no API, authentication, database, tenant boundary, queue, SIEM, EDR, identity provider, or threat-intelligence connector in this version. Client-side state is not a security boundary.

## Production architecture prerequisites

A production implementation must add authenticated server routes, server-enforced tenant and role authorization, parameterized persistence, rate limiting, input validation at each trust boundary, protected secret/key management, append-only or tamper-evident audit storage, retention controls, observability, backup/recovery, and authorized provider adapters. Every external action must be scoped, previewed, approved when high impact, logged, and reversible where feasible. The UI must display verified provider status rather than infer it.
