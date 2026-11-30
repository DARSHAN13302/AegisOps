# Limitations and production-readiness gaps

This release is a frontend demonstration with synthetic records and in-memory actions. It has no backend, authentication, roles, tenant isolation, database, live detection, external enrichment, endpoint/network monitoring, file upload, persistent evidence, encryption service, or automated containment.

Local rule matching is incomplete and may produce false positives or false negatives. A digest calculated in a browser does not establish who collected a file, when it was collected, or whether it remained unchanged. A technical indicator does not prove the identity or location of a person. No framework mapping in this UI represents a certification or formal compliance assessment.

Treat all counts, statuses, and charts as demonstration content unless a future build verifies and labels a real source. Complete the requirements in `SECURITY.md`, `ARCHITECTURE.md`, `INTEGRATIONS.md`, and `DEPLOYMENT.md` before handling real security operations.
