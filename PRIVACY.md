# Privacy and data handling

AegisOps stores account information, authenticated workspace records and operational metadata in PostgreSQL. Do not enter real personal, confidential or security-incident information until production privacy, retention and access controls have been independently reviewed.

## Account usernames

Usernames are persisted as canonical lowercase account identifiers; the original display form is also stored. Do not use email addresses, phone numbers, government identifiers, passwords or other sensitive personal information as usernames.

While self-service registration is enabled in development and preview, the availability endpoint reveals only whether a requested username is already in use. It does not return the associated account, email address, display name, tenant or other profile data. The endpoint is rate limited and is disabled on the production deployment while public self-registration is disabled. Availability is not proof of identity or ownership.

## Demonstration data

Input and prompt text in browser-only testers is evaluated locally in the current browser session and is not sent to a model or remote service. The optional forensic digest reads a user-selected file locally in the browser, limited to 5 MiB; the file is not uploaded, retained, or represented as authenticated evidence. The SOC charts and initial demo alerts remain synthetic.

Before a production release, define a lawful purpose and consent model, data minimization, retention/deletion schedules, access logging, data-subject procedures, encryption and key management, backup protection, tenant isolation, and provider-specific data flows. Keep secrets and sensitive values out of audit events.

## Cache storage

The Cache Ledger stores only small, derived, non-sensitive values. The initial cached value is a per-user/per-tenant count summary. Do not cache passwords, email addresses, sessions, credentials, security event descriptions, incident evidence or personal data. The management API displays metadata only. Cache entries expire and can be invalidated; they are not an authoritative record or audit history.
