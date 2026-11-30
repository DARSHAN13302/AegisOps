# Privacy and data handling

The current build uses synthetic operational records and does not connect to personal accounts, endpoints, networks, identity providers, or cloud storage. Do not enter real personal or confidential information.

Input and prompt text is evaluated locally in the current browser session and is not sent to a model or remote service. The optional forensic digest reads a user-selected file locally in the browser, limited to 5 MiB; the file is not uploaded, retained, or represented as authenticated evidence. The demo does not use localStorage for persistence.

Before a production release, define a lawful purpose and consent model, data minimization, retention/deletion schedules, access logging, data-subject procedures, encryption and key management, backup protection, tenant isolation, and provider-specific data flows. Keep secrets and sensitive values out of audit events.
