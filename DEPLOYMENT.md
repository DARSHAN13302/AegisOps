# Deployment readiness

The app can be deployed as a demonstration frontend. It is not production-ready as a cybersecurity service and must not be used to protect or respond to real infrastructure.

Before production use, implement and independently assess server-side authentication, tenant-scoped authorization, protected persistence, secure secret/key management, audit integrity, rate limiting, abuse monitoring, data retention/deletion, backup and recovery, provider adapters, and operational support. Configure provider credentials only in server-side deployment environments. Verify headers and all data flows in the deployed environment; a local build is not evidence that production controls are active.
