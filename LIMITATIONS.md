# Limitations and production-readiness gaps

This release adds Better Auth email/password sessions, a per-user personal tenant, Neon-backed asset/event/alert/audit tables, authenticated Next.js read routes, and a separate FastAPI service with signed-token authorization and selected audited writes. The FastAPI service is not deployed or wired into the preview UI. Tenant membership administration and account recovery/verification flows are not built.

The SOC charts, initial events, local testers, and in-session alert controls remain synthetic; they do not write to the database or represent live detection. No external enrichment, endpoint/network monitoring, upload, persistent evidence chain, automated retention/deletion, audit tamper-evidence, built-in rate limiter, or containment action exists. Do not use the platform to protect or respond to real infrastructure.

Local rule matching can produce false positives or false negatives. Browser-calculated digests do not establish chain of custody. A technical indicator does not prove a person's identity or location. Framework mappings are references, not certifications. Review `SECURITY.md`, `ARCHITECTURE.md`, `INTEGRATIONS.md`, and `DEPLOYMENT.md` before any production security use.
