# Cybersecurity Threat Model and Defensive Roadmap
**Research cut-off:** 26 December 2026  
**Product:** AegisOps  
**Status:** Defensive engineering research and roadmap; not a certification, penetration-test report, or claim of production readiness.

## 1. Executive assessment

Cybersecurity is not one problem and no product can reliably defend every platform, sector and attacker technique with one detector. AegisOps should be a focused defensive system with clear evidence boundaries:

1. **Know what exists:** assets, users, identities, software, devices and their owners.
2. **Reduce attack paths:** patching, least privilege, configuration baselines, device policy and secure defaults.
3. **Observe important changes:** authentication, service/process, startup, privilege, removable-media and control-plane events.
4. **Correlate evidence:** combine related events across time, user, asset and source; preserve provenance and uncertainty.
5. **Respond safely:** present reversible playbooks and require an authorized human to approve disruptive actions.
6. **Recover:** protect backups, identity recovery, audit records and tested restoration paths.

The current AegisOps feature branch is an early-stage web workspace. It has Better Auth sessions, tenant-scoped PostgreSQL records, bounded assistant requests, an advisory-only Gemini assistant and a separate FastAPI service. The dashboard's sample telemetry and several local security demonstrations remain simulated. There is no deployed endpoint agent, USB enforcement driver, live SIEM/EDR/network ingestion, malware scanner, threat-intelligence connector, forensic chain of custody or automated containment. Those distinctions must remain visible in product copy and demonstrations.

**Recommended product focus:** removable-media visibility and policy; Linux privilege/configuration posture auditing without exploitation; Windows process/service monitoring; reliable evidence ingestion and audit; then controlled analyst workflow. Do not attempt to become a universal EDR, SIEM, vulnerability scanner and autonomous SOC agent in one release.

## 2. Threat evolution: from early computing to current operations

| Period | Broad evolution | Defensive lesson |
|---|---|---|
| 1970s–1980s | Phone-system abuse, early viruses, worms, unauthorized access to shared systems and removable-media spread | Authentication, isolation, trusted boot and media hygiene matter. |
| 1990s | Internet worms, macro malware, web-server compromise, password guessing, early botnets and denial of service | Patch management, input validation, network segmentation and central logging become essential. |
| 2000s | Mass exploitation, SQL injection, botnets, credential theft, web shells, spam/phishing and financially motivated crime | Secure coding, asset inventory, anti-malware, egress monitoring and incident response need to work together. |
| 2010s | Ransomware, exploit kits, cloud adoption, mobile compromise, supply-chain attacks, targeted espionage, credential replay and abuse of legitimate administration tools | Identity, cloud configuration, backups, endpoint visibility and supplier assurance become core controls. |
| 2020–2024 | SaaS/OAuth abuse, remote-work identity attacks, API abuse, software package and CI/CD compromise, cloud control-plane attacks, ransomware extortion and data theft | Protect tokens and build systems; monitor control planes; treat third-party access as part of the attack surface. |
| 2025–2026 | Faster vulnerability discovery and exploitation, voice/social engineering, session-token compromise, recovery denial, AI-assisted operations and agent/MCP trust-boundary failures | Security must be continuous, evidence-led and designed for machine-speed workflows—not dependent on static signatures or slow manual hand-offs. |

The lifecycle language in MITRE ATT&CK is useful for organizing defensive coverage: reconnaissance, resource development, initial access, execution, persistence, privilege escalation, stealth, defense impairment, credential access, discovery, lateral movement, collection, command and control, exfiltration and impact. It is a knowledge base of observed behaviour, not a checklist that proves a system is secure.

## 3. Current threat signals supported by public sources

### 3.1 Exploitation, identity and ransomware

- Verizon's 2026 DBIR highlights software vulnerability exploitation as a leading initial-access path in its dataset, alongside ransomware, AI-assisted activity and increased mobile social-engineering success. Use the figures as report-specific observations, not universal risk probabilities.
- Mandiant's M-Trends 2026 describes exploitation, interactive/voice-based social engineering, stolen legitimate credentials, stealthy persistence, edge-device exposure and attacks on identity and virtualization infrastructure. It also describes a sharp compression of the time between initial access and follow-on criminal activity.
- Google Threat Intelligence Group's September 2026 reporting describes a transition from basic prompts to agentic AI workflows and AI-enabled automation, including operations in which attacker workflows moved from cloud-resource compromise to large-scale credential-harvesting activity in hours.
- CERT-In Advisory CIAD-2026-0037 (7 August 2026) describes Microsoft 365 campaigns involving password spraying, device-code phishing, OAuth-flow abuse, session-token compromise and business-email compromise. The defensive point is that MFA alone is not sufficient if session and OAuth controls are weak.
- CERT-In Advisory CIAD-2026-0049 (15 October 2026) describes unauthorized activity involving AI agents and misuse of agentic tools against Indian ICT assets. It is a strong reason to enforce explicit authorization, tool allowlists and human approval boundaries.

### 3.2 AI and agentic systems

OWASP's 2026 Agentic Applications material identifies risks including agent goal hijacking, tool misuse, identity/privilege abuse, agentic supply-chain vulnerabilities, unexpected code execution, memory/context poisoning, insecure inter-agent communication, cascading failures, human-agent trust exploitation and rogue agents.

AegisOps currently keeps its AI assistant advice-only. Preserve that property. Prompt filtering alone is not an adequate boundary. If actions are ever added, every tool needs a narrow schema, a distinct service identity, tenant-scoped authorization, short-lived capability, an allowlist, approval for high-impact actions, a complete audit record, timeouts, replay protection and an independently testable deny path.

### 3.3 Cryptography and long-term data

NIST published NISTIR 8547 in October 2026 to guide migration from quantum-vulnerable public-key algorithms to post-quantum standards. This is a crypto-inventory and migration-planning issue, not evidence that ordinary deployed encryption has suddenly become breakable. Organizations should inventory where public-key cryptography is used, identify long-lived sensitive data and plan supported algorithm transitions rather than inventing proprietary cryptography.

## 4. Threat domains and practical defensive requirements

| Domain | Common high-level attacker behaviour | Defenses and useful evidence |
|---|---|---|
| Identity, credentials and sessions | Credential reuse, phishing, OAuth consent abuse, stolen cookies/tokens, MFA fatigue, recovery/help-desk impersonation and abuse of service identities | Phishing-resistant MFA where feasible; remove legacy authentication; short-lived scoped tokens; session revocation; conditional access; privileged-access separation; alerts for unusual sign-in, token, consent and recovery events. |
| People, email, messaging and voice | Impersonation, business-email compromise, malicious links/attachments, QR lures, fake support requests and synthetic voice/video | Out-of-band verification for sensitive requests; attachment isolation; browser protection; reporting workflow; help-desk identity checks; dual approval for payment/account recovery changes. |
| Windows endpoints | Suspicious service, driver, startup, scheduled-task, script or process-tree changes; credential-store access; use of trusted system utilities for unexpected work | Windows Security/System/PowerShell telemetry; Sysmon where appropriate; service configuration baselines; application control; EDR integration; parent/child process context; signed agent updates and tamper monitoring. |
| Linux endpoints and servers | Excessive sudo rights, unsafe SUID/SGID or file capabilities, writable service definitions, exposed secrets, weak SSH/PAM configuration, unexpected scheduled jobs and kernel/container weaknesses | Read-only posture checks; file ownership/permission and capability inventory; sudoers review; systemd/cron/SSH/PAM baseline; package/kernel inventory; auditd or osquery evidence; container and namespace hardening. |
| Removable media and USB | Unapproved storage devices, impersonated device identity, data movement, malicious files and abuse of unattended devices | Device inventory with vendor/product/serial where available; first-seen and user/host context; approved-device policy; read-only/no-execute options where supported; malware scanning only in a controlled service; encryption and data-loss controls; explicit user notice and audit. Do not assume VID/PID alone proves device identity. |
| Network, edge and remote access | Exploitation of exposed edge services, VPN/firewall compromise, insecure management interfaces, DNS abuse and lateral movement | External attack-surface inventory; patch known exploited vulnerabilities; harden remote administration; segmentation; DNS/network telemetry; secure management plane; configuration backups; independent monitoring outside the endpoint agent. |
| Cloud and SaaS | Exposed storage, excess IAM permissions, workload-identity abuse, token theft, shadow SaaS and control-plane misuse | Cloud asset inventory; least-privilege roles; workload identity; short-lived credentials; audit control-plane events; secret scanning; conditional access; public-storage checks; alert on new keys, grants, role changes and unusual exports. |
| Web applications and APIs | Broken access control, injection, unsafe parsing, misconfiguration, weak authentication, business-logic abuse and denial of service | Object-level authorization on every data operation; parameterized queries; schema validation; body and pagination limits; no-store for private data; CSRF/CORS controls; secure headers; rate limits; safe errors; integration and fuzz tests. |
| Software supply chain and CI/CD | Dependency confusion/typosquatting, compromised packages/actions, maintainer account compromise, poisoned build scripts and untrusted artifacts | Lockfiles; automated dependency alerts; reviewed updates; pinned or verified build actions; least-privilege workflow tokens; protected environments; SBOM; provenance/attestations; secret scanning; isolated builds; signed release artifacts. |
| Data, privacy and exfiltration | Bulk export, cloud-sync abuse, insider misuse, database snapshots, extortion and deletion/tampering of evidence | Data classification; minimization; purpose-specific retention; export logging; DLP where appropriate; encryption in transit/at rest; managed keys; immutable/offline backups; tested restore; access review; tenant isolation. |
| Mobile, browsers and extensions | Malicious apps/extensions, mobile phishing, device theft, session theft and abuse of browser permissions | Managed-device policy; app/extension allowlists; OS updates; mobile threat protection; device lock/encryption; session revocation; browser isolation for risky work; minimal browser permissions. |
| IoT, OT and ICS | Default/weak credentials, old firmware, insecure remote management, flat networks and unsafe interaction with physical processes | Asset inventory; passive discovery; segmentation and industrial DMZ; vendor-supported firmware; allowlisted communications; change windows; safety-engineered response; do not perform active scans or containment on production OT without approval. |
| AI/ML, RAG, agents and MCP | Prompt/goal hijacking, poisoned retrieval or memory, tool misuse, model/data supply-chain compromise, secret leakage, unsafe output handling and excessive agent permissions | Separate data from instructions; provenance-tag retrieved content; narrow tool schemas; capability-based authorization; sandboxing; no secrets in prompts; output validation/encoding; human approvals; model and dependency inventory; agent action audit. |
| Cryptography and key management | Weak or obsolete algorithms, leaked keys, poor randomness, certificate mismanagement and long-term confidentiality exposure | Standard cryptographic libraries; TLS 1.3 where supported; managed key lifecycle; rotation and revocation; algorithm inventory; crypto-agility; plan for NIST PQC standards. Never design a home-grown cipher. |
| Availability and resilience | DDoS, destructive malware, cloud quota exhaustion, backup deletion and disruption of identity/virtualization planes | DDoS protection; resource quotas; offline/immutable backups; restore drills; alternate identity recovery; incident communications; service dependency mapping; graceful degradation. |

## 5. Attacker shortcuts defenders must account for

The most consequential shortcuts are often not novel exploits. Defenders should assume an adversary may prefer:

- **Valid access over malware:** stolen user, administrator, workload or session credentials can blend into ordinary activity.
- **Trusted systems over custom tooling:** legitimate remote-management, scripting, browser and cloud functions can be abused.
- **The weakest supplier or integration:** a trusted vendor, dependency, extension, build action or managed service can become an indirect route.
- **The control plane over the endpoint:** identity, hypervisor, backup, cloud IAM, edge appliance or CI/CD access can bypass endpoint-only visibility.
- **Low-noise footholds over immediate impact:** advertising, support impersonation, OAuth grants or browser add-ons may look low severity before later abuse.
- **Recovery denial over only encryption:** loss of backups, identity administration or virtualization can make an incident much harder to recover from.
- **Automation over patience:** AI can accelerate analysis, personalization and task orchestration, reducing defenders' response window.

These are threat-modelling assumptions supported by the cited incident-response and threat-intelligence reports. They are not instructions for reproducing an intrusion.

## 6. Frameworks and techniques to use as engineering tools

| Framework or method | How AegisOps should use it |
|---|---|
| MITRE ATT&CK | Map each detection to a behaviour, platform, data source, test and mitigation. Track coverage gaps; never treat mapped coverage as proof of detection efficacy. |
| MITRE ATLAS | Threat-model AI components, retrieval, model supply chain, agent tools and AI-enabled misuse. |
| OWASP Top 10:2025 | Baseline web application risk reviews and release checklists. |
| OWASP API Security Top 10 | Review object-level authorization, authentication, resource consumption, function-level authorization and unsafe API dependencies. |
| OWASP Top 10 for Agentic Applications 2026 | Keep the assistant read-only and use this as a gate before adding tools, agents or memory. |
| NIST CSF 2.0 | Organize governance, identify, protect, detect, respond and recover outcomes and product maturity claims. |
| NIST SSDF (SP 800-218) | Embed secure development, code review, testing, release integrity and vulnerability response in the build process. |
| NIST SP 800-61r3 | Integrate preparation, detection, response and recovery into the wider risk program. |
| CIS Controls v8.1 | Prioritize essential safeguards for inventory, software, data, configuration, accounts, access, vulnerability and audit-log management. |
| CISA KEV | Prioritize vulnerabilities known to be exploited in the wild; combine with exposure, asset criticality and reachability. |
| STRIDE and attack trees | Review spoofing, tampering, repudiation, information disclosure, denial of service and elevation of privilege at every trust boundary. |
| Zero Trust | Authenticate and authorize each request and workload; do not trust a request merely because it came from an internal network. |

### Defensive analytics and algorithms

Use the simplest method that can be validated:

1. **Deterministic rules and baselines:** allowlists, configuration policy, Sigma-style event rules and known-bad indicators. Version every rule and attach the source, rationale and test evidence.
2. **Time-window correlation:** connect related authentication, USB, service, process and asset events by user, host, event time and correlation ID. Use explicit state machines for multi-event sequences.
3. **Statistical anomaly detection:** robust medians/MAD, exponentially weighted moving averages and cumulative-sum monitoring can identify deviations from a stable baseline. Account for seasonality, maintenance windows and changing workloads.
4. **Graph correlation:** model users, machines, processes, services, devices, sessions and cloud resources as nodes and relationships as edges. Use graph context to explain unusual paths; don't treat graph centrality as maliciousness.
5. **Supervised ML:** only after labelled, representative data exists. Measure precision, recall, false-positive rate, drift and performance by environment. Keep a human reviewer for high-impact decisions.
6. **LLM assistance:** use for summarization, explanation and analyst education—not as the source of truth, a malware verdict, an authorization engine or an autonomous responder.

Risk priority should combine severity, known exploitation, exposure/reachability, asset criticality, privilege and compensating controls. CVSS alone is not a complete patch queue. Include CISA KEV and, where appropriate, EPSS as inputs—not as automatic remediation commands.

## 7. AegisOps reference architecture

### 7.1 Data and trust boundaries

- **Endpoint collector:** least-privilege service; explicit event allowlist; no arbitrary shell; signed update packages; device identity; encrypted local queue; bounded disk use; safe retry/backpressure; tamper signals.
- **Transport:** mutually authenticated service identity; short-lived scoped credentials; replay-resistant event identifiers and sequence numbers; TLS; strict schema and size limits.
- **Ingestion API:** authenticate the collector; verify tenant and device enrollment; validate timestamp and schema; reject malformed or oversized data; rate limit by tenant/device; deduplicate; quarantine suspicious records instead of silently trusting them.
- **Event store:** separate raw/minimized evidence from derived findings; append-only application operations; protected retention; signed checkpoints or hash-chain verification for tamper evidence; export controls.
- **Detection service:** versioned rules and baselines; deterministic output; confidence and rationale fields; ATT&CK mapping; analyst feedback that does not silently retrain production models.
- **Analyst workspace:** tenant-scoped RBAC; safe rendering; audit all sensitive actions; clear labels for simulated, manually entered, and sensor-originated events.
- **AI assistant:** advisory only; only minimized context; no tool access by default; treat logs and documents as hostile untrusted content; redact secrets; cite the event IDs used in each explanation.
- **Response broker (future):** separate service, narrow capabilities, approval gates, simulation mode, expiry, idempotency, rollback, policy check and signed audit. Never put broad endpoint administrator credentials in the AI process.

### 7.2 Immediate findings from the current feature branch

**Implemented in the reviewed feature branch:**
- Better Auth server-side session validation.
- User and tenant scoping in persistent records queries.
- Bounded and allowlisted record fields; sensitive-text redaction.
- Transactional audit inserts for supported record creation.
- A separate FastAPI token model with issuer/audience/scope/expiry validation and membership rechecks.
- An assistant that is server-side, bounded and advisory-only, with no function calling or action tools.
- A streaming 16 KiB request-body bound on the assistant route.
- In this security-hardening change, the records POST route now uses a shared streaming body reader with a 16 KiB limit before JSON parsing.

**Still missing or not verified:**
- Independent cross-tenant and role-based authorization tests against a real database.
- Shared/distributed API rate limiting; the assistant's in-memory throttle is per instance only.
- Consistent no-store responses and request-size limits across every current and future API route.
- Tamper-evident audit checkpoints and retention/deletion automation.
- Restore-tested backups, disaster-recovery runbook and evidence custody verification.
- Automated SAST/SCA/secret scanning coverage in every default-branch workflow; this roadmap adds CodeQL and Dependabot configuration, but repository settings and generated alerts still need verification.
- Live endpoint agents, device control, SIEM/EDR integrations, cloud telemetry and production threat enrichment.
- Independent penetration testing and authenticated hosted-browser QA.
- Production deployment and operational monitoring for the separate FastAPI service.

### 7.3 Priority backlog

| Priority | Work | Acceptance evidence |
|---|---|---|
| P0 | Bounded body parsing and pagination on every API; explicit no-store on authenticated data; shared rate limit for all public routes | Oversize, malformed, replay, flood and cache tests; no cross-tenant data in responses. |
| P0 | Real database authorization test matrix for owner/admin/analyst/viewer and two tenants | Automated tests prove read/write/denial boundaries using distinct test identities and records. |
| P0 | Dependency monitoring, CodeQL, secret scanning and least-privilege CI workflows | CI results, dependency alerts, workflow permissions review and remediation evidence. |
| P0 | Audit integrity design and recovery plan | Tamper simulation is detected; backup restore has measured RTO/RPO and repeatable runbook. |
| P1 | Device enrollment and signed endpoint event schema | Invalid signatures, unknown devices, sequence gaps and tenant mismatch are rejected/quarantined. |
| P1 | Linux posture auditor, read-only | Unit/integration fixtures cover SUID/SGID, capabilities, sudo policy, writable services, scheduled jobs and SSH/PAM settings; no system changes during scan. |
| P1 | Windows service/process telemetry | Signed event schema; service/process ancestry and change context; synthetic tests cover expected and suspicious cases. |
| P1 | Removable-media inventory and policy events | Device attach/remove, approval, mount mode and policy decision appear in audit with privacy minimization. |
| P2 | Correlation engine and detection rules | Every detection has a rule ID/version, source evidence, confidence, ATT&CK mapping, false-positive feedback and regression test. |
| P2 | Threat-intelligence enrichment | Source and feed provenance, expiry, confidence, deduplication, licensing and offline failure handling are tested. |
| P3 | Controlled response broker | Simulate-only first; signed approval; least-privilege actions; idempotency; timeout; rollback; complete audit. |
| P3 | Optional AI agent capabilities | Separate threat model, authorization model, red-team evaluations, data boundaries and explicit per-action approval before any action is enabled. |

## 8. Future scenarios for 2027–2030

These are scenarios, not predictions of specific incidents. Confidence describes whether the broad trend is plausible given current evidence, not a numerical probability.

| Scenario | Confidence | Resilient design response |
|---|---|---|
| AI-assisted vulnerability discovery and faster exploitation of exposed systems | High | Inventory, exposure-aware patching, KEV prioritization, virtual patching/mitigations and rapid validation. |
| Browser/session/OAuth token compromise remains a major initial-access path | High | Phishing-resistant MFA, short-lived credentials, device/session binding where supported, OAuth app governance and continuous session monitoring. |
| Compromise of agent tools, MCP servers, extensions, models and retrieval data | Medium–high | Signed/provenanced components, tool allowlists, context provenance, sandboxing, no ambient credentials and approval gates. |
| Ransomware increasingly targets identity, hypervisors and backups | High | Independent backup credentials, offline/immutable copies, recovery drills, separate admin planes and restore verification. |
| Edge/IoT/OT compromise remains a visibility gap | Medium–high | Asset inventory, passive monitoring, segmentation and vendor-supported update plans. |
| Voice/deepfake and multi-channel impersonation attacks become more convincing | High | Out-of-band verification and dual approval; never make voice recognition a security factor. |
| Retrieval/memory/data poisoning degrades AI-assisted decisions over time | Medium–high | Source provenance, scoped retrieval, human review, context expiration and evaluations with adversarial documents. |
| Harvest-now/decrypt-later pressure accelerates cryptographic migration | Medium | Inventory cryptography and data lifetime; use NIST migration guidance and crypto agility. |
| More autonomous multi-stage intrusion workflows | Medium | Detect abnormal sequences, shorten response time, and ensure that automation on the defensive side is itself constrained and auditable. |
| New device classes and AI-enabled hardware widen removable-media and peripheral risk | Medium | Device identity beyond a single hardware ID, signed firmware provenance, default-deny policy where safe and user-visible approval. |

## 9. Validation and operating metrics

Measure real security outcomes rather than number of dashboard widgets:

- Asset inventory coverage and percentage of assets with an owner.
- Percentage of externally exposed assets with current patch status and KEV disposition.
- Mean time to detect and mean time to acknowledge/contain, split by event class.
- Precision, recall and false-positive rate for each detection rule using labelled test cases.
- Percentage of endpoint events with verified device identity, valid signature, sequence and timestamp provenance.
- Unauthorized cross-tenant read/write test pass rate: target 100% denied.
- Percentage of sensitive API responses with no-store and all body limits enforced.
- Percentage of audit events with verified integrity and source attribution.
- Backup restore success rate and observed RTO/RPO.
- Dependency vulnerabilities aged by severity and exposure, and median remediation time.
- AI assistant evaluation results for prompt injection, secret extraction, unsafe advice and unsupported capability claims.

Do not report a metric as a product capability until it is measured against a repeatable test and a defined denominator.

## 10. Source register

All sources below were checked for this research cut-off. Vendor threat reports are valuable but reflect each publisher's visibility and methodology; corroborate before treating a single report as a universal trend.

1. Verizon, **2026 Data Breach Investigations Report**: https://www.verizon.com/business/resources/reports/dbir/
2. Google Cloud / Mandiant, **M-Trends 2026** (23 March 2026): https://cloud.google.com/blog/topics/threat-intelligence/m-trends-2026
3. Google Threat Intelligence Group, **From Prompting to Autonomy – The Evolution of Adversarial AI** (8 September 2026): https://cloud.google.com/blog/topics/threat-intelligence/from-prompting-to-autonomy-the-evolution-of-adversarial-ai
4. CERT-In, **CIAD-2026-0037 – Emerging Threats Targeting Microsoft 365** (7 August 2026): https://www.cert-in.org.in/s2cMainServlet?VLCODE=CIAD-2026-0037&pageid=PUBVLNOTES02
5. CERT-In, **CIAD-2026-0049 – AI Agents as Attack Vectors** (15 October 2026): https://www.cert-in.org.in/s2cMainServlet?VLCODE=CIAD-2026-0049&pageid=PUBVLNOTES02
6. OWASP, **Top 10:2025**: https://owasp.org/projects/top-ten
7. OWASP GenAI Security Project, **Top 10 for Agentic Applications 2026**: https://genai.owasp.org/resource/owasp-top-10-for-agentic-applications-for-2026/
8. OWASP, **API Security Top 10 – API1:2023 Broken Object Level Authorization**: https://api-security.owasp.org/editions/2023/en/0xa1-broken-object-level-authorization/
9. MITRE, **ATT&CK Enterprise Matrix**: https://attack.mitre.org/matrices/enterprise/
10. MITRE, **ATLAS AI Threat Matrix**: https://atlas.mitre.org/
11. NIST, **Cybersecurity Framework 2.0** (26 February 2024): https://www.nist.gov/publications/nist-cybersecurity-framework-csf-20
12. NIST, **SP 800-218 Secure Software Development Framework v1.1**: https://csrc.nist.gov/Pubs/sp/800/218/Final
13. NIST, **SP 800-61 Rev. 3 Incident Response** (3 April 2025): https://csrc.nist.gov/pubs/sp/800/61/r3/final
14. NIST, **NISTIR 8547 Transition to Post-Quantum Cryptography Standards** (October 2026): https://csrc.nist.gov/pubs/ir/8547/final
15. CIS, **Critical Security Controls v8.1**: https://www.cisecurity.org/controls/v8-1
16. CISA, **Known Exploited Vulnerabilities Catalog and prioritization guidance**: https://www.cisa.gov/known-exploited-vulnerabilities-catalog
17. GitHub, **Dependabot version updates**: https://docs.github.com/en/code-security/concepts/supply-chain-security/dependabot-version-updates
18. GitHub, **CodeQL Action v4 lifecycle and release information**: https://github.com/github/codeql-action/releases

**India-specific compliance note:** CERT-In reporting and log-retention requirements are legal/operational obligations that depend on the applicable direction, entity and incident. Treat the relevant current CERT-In directions and FAQs as requirements to assess with qualified counsel and the organization's incident-response owner; do not hard-code a generic deadline or retention promise into the product without that review.
