export type DemoSeverity = 'Critical' | 'High' | 'Medium' | 'Low'

export type DemoRecord = {
  id: string
  title: string
  detail: string
  status: string
  severity: DemoSeverity
  source: string
}

export type ModuleDefinition = {
  eyebrow: string
  title: string
  description: string
  summary: string
  records: DemoRecord[]
}

const record = (
  id: string,
  title: string,
  detail: string,
  status: string,
  severity: DemoSeverity,
  source: string,
): DemoRecord => ({ id, title, detail, status, severity, source })

export const extendedModules: Record<string, ModuleDefinition> = {
  'Personal Security': {
    eyebrow: 'PERSONAL / SECURITY CENTER',
    title: 'Personal security',
    description: 'Review sample personal assets and account-protection guidance.',
    summary: 'No personal devices or accounts are enrolled. The examples below are synthetic and do not represent real telemetry.',
    records: [
      record('P-ASSET-01', 'Personal laptop', 'Device enrollment is not configured; update and disk-encryption state are unknown.', 'Not enrolled', 'Medium', 'Sample asset'),
      record('P-ACCT-02', 'Primary email account', 'Enable multifactor authentication and review active sessions with your provider.', 'Guidance only', 'Low', 'User checklist'),
      record('P-DATA-03', 'Personal cloud storage', 'Review sharing links, recovery options, and retention settings in the provider console.', 'Not connected', 'Low', 'User checklist'),
    ],
  },
  'Enterprise SOC': {
    eyebrow: 'OPERATIONS / ENTERPRISE SOC',
    title: 'Enterprise SOC',
    description: 'A tenant-aware operational overview for authorized organizational telemetry.',
    summary: 'No organization, tenant, or live event source is connected. All listed records are demonstration fixtures.',
    records: [
      record('SOC-001', 'Cloud workload inventory', 'Connector setup is required before assets or posture can be evaluated.', 'Unavailable', 'Medium', 'Integration status'),
      record('SOC-002', 'Identity provider events', 'No identity provider events have been ingested.', 'Unavailable', 'Low', 'Integration status'),
      record('SOC-003', 'Sample analyst queue', 'Synthetic alert records are provided to demonstrate triage workflows.', 'Demo data', 'High', 'AegisOps sample'),
    ],
  },
  'Threat Intelligence': {
    eyebrow: 'INVESTIGATE / THREAT INTELLIGENCE',
    title: 'Threat intelligence',
    description: 'Record and review indicators for infrastructure you are authorized to investigate.',
    summary: 'Indicator checks run locally for format only. No reputation service, DNS lookup, or external enrichment is connected.',
    records: [
      record('IOC-1042', '198.51.100.27', 'Documentation-only IP range; retained as a synthetic example.', 'Sample indicator', 'Medium', 'RFC 5737 documentation range'),
      record('IOC-1041', 'sha256: demo artifact', 'Example file indicator without a downloadable or executable sample.', 'Sample indicator', 'Low', 'AegisOps sample'),
    ],
  },
  'Attack Investigation': {
    eyebrow: 'INVESTIGATE / AUTHORIZED SCOPE',
    title: 'Attack investigation',
    description: 'Document observations and hypotheses without identifying private individuals or taking action against third parties.',
    summary: 'Keep observed facts, correlated indicators, and analyst hypotheses separate. An IP address is not proof of a person’s identity or location.',
    records: [
      record('CASE-014', 'Suspicious authentication sequence', 'Observed: repeated failed sign-ins in the synthetic event set. Attribution is not established.', 'Triage', 'High', 'Demo event correlation'),
      record('CASE-013', 'Infrastructure relationship review', 'Hypothesis: two sample indicators may share a provider. No external source has verified this.', 'Needs review', 'Low', 'Analyst hypothesis'),
    ],
  },
  'Digital Forensics': {
    eyebrow: 'EVIDENCE / DIGITAL FORENSICS',
    title: 'Digital forensics',
    description: 'Calculate a local SHA-256 digest for a selected sample file and record a demonstration event.',
    summary: 'Files are read in this browser only and are not uploaded or retained. A browser hash alone is not chain-of-custody evidence.',
    records: [
      record('EVD-209', 'Sample acquisition record', 'No evidence has been collected into a protected server-side evidence store.', 'Demo only', 'Low', 'Local demonstration'),
      record('EVD-208', 'Chain-of-custody controls', 'Append-only storage, collector identity, access history, and retention controls are not configured.', 'Unavailable', 'Medium', 'Production prerequisite'),
    ],
  },
  'Deception Lab': {
    eyebrow: 'DEFENSE / DECEPTION LAB',
    title: 'Deception lab',
    description: 'Review synthetic decoy interactions in a safe, non-networked demonstration.',
    summary: 'No honeypot is deployed. This page does not expose a decoy service, collect visitor data, or permit outbound connections.',
    records: [
      record('DCP-021', 'Decoy document access', 'Synthetic interaction against a fictional decoy asset.', 'Needs review', 'Medium', 'Simulated event'),
      record('DCP-020', 'Honey credential reference', 'Non-functional placeholder; cannot authenticate to any service.', 'Contained demo', 'Low', 'Simulated event'),
    ],
  },
  'Incident Response': {
    eyebrow: 'OPERATIONS / INCIDENT RESPONSE',
    title: 'Incident response',
    description: 'Walk through an incident lifecycle using simulated state transitions only.',
    summary: 'Actions on this page update local demonstration state. They do not revoke sessions, quarantine devices, block traffic, or contact providers.',
    records: [
      record('INC-047', 'Suspicious account activity', 'Synthetic case for triage, investigation, containment planning, recovery, and review.', 'Triage', 'High', 'Demo incident'),
      record('INC-046', 'Unusual data-sharing alert', 'Synthetic case. Preserve relevant evidence and confirm scope before any real response.', 'Investigation', 'Medium', 'Demo incident'),
    ],
  },
  'Identity Security': {
    eyebrow: 'IDENTITY / ACCESS SECURITY',
    title: 'Identity security',
    description: 'Review sample access risks and identity controls without changing real accounts.',
    summary: 'There is no identity provider connection. Session revocation, role assignment, MFA, and passkey state cannot be verified here.',
    records: [
      record('ID-311', 'Privileged role review', 'Review least-privilege assignments in an authorized identity provider.', 'Not connected', 'High', 'Integration required'),
      record('ID-310', 'MFA coverage', 'No user directory is connected; coverage is unknown.', 'Unknown', 'Medium', 'Integration required'),
    ],
  },
  'Endpoint Security': {
    eyebrow: 'ASSETS / ENDPOINT SECURITY',
    title: 'Endpoint security',
    description: 'View example endpoint posture fields and authorized agent prerequisites.',
    summary: 'A website cannot inspect devices or private networks. Device telemetry requires an enrolled endpoint agent and explicit authorization.',
    records: [
      record('END-008', 'Managed workstation', 'OS version, encryption, patch, and EDR state have not been reported.', 'Not enrolled', 'Medium', 'Sample inventory'),
      record('END-007', 'Endpoint isolation', 'No EDR connector is configured; no isolation action is available.', 'Unavailable', 'Low', 'Integration required'),
    ],
  },
  'Network Security': {
    eyebrow: 'ASSETS / NETWORK SECURITY',
    title: 'Network security',
    description: 'Review the authorized network-telemetry integration surface.',
    summary: 'No network sensor or flow data is connected. This frontend does not scan hosts, probe services, or inspect a private network.',
    records: [
      record('NET-031', 'DNS event stream', 'Zeek, Suricata, or an equivalent authorized event source must be configured.', 'Unavailable', 'Low', 'Integration required'),
      record('NET-030', 'Firewall policy review', 'Import policy findings from an owned environment for review.', 'Not assessed', 'Medium', 'Authorized data only'),
    ],
  },
  'Vulnerability Management': {
    eyebrow: 'EXPOSURE / VULNERABILITY MANAGEMENT',
    title: 'Vulnerability management',
    description: 'Prioritize imported findings from assets you own or are explicitly authorized to assess.',
    summary: 'No scanner or SBOM is connected. This page does not run scans or validate exploitability against any host.',
    records: [
      record('VULN-DEMO-01', 'Sample dependency advisory', 'Illustrative finding; import a verified scanner report for real asset analysis.', 'Needs triage', 'High', 'Synthetic finding'),
      record('SBOM-001', 'Software inventory', 'CycloneDX or another supported SBOM can be attached after a secure ingestion path is implemented.', 'Not configured', 'Low', 'Production prerequisite'),
    ],
  },
  'Data Protection': {
    eyebrow: 'PRIVACY / DATA PROTECTION',
    title: 'Data protection',
    description: 'Review sample data classifications and privacy-by-design controls.',
    summary: 'No files, identities, or external storage are connected. No data discovery or encryption-at-rest claim is made.',
    records: [
      record('DATA-04', 'Confidential records', 'Classify data, restrict access, minimize collection, and define a retention period.', 'Policy guidance', 'Medium', 'Sample control'),
      record('DATA-03', 'Sharing review', 'Review authorized sharing settings in the source system.', 'Not connected', 'Low', 'Integration required'),
    ],
  },
  'Security Rules': {
    eyebrow: 'DETECTION / RULE MANAGEMENT',
    title: 'Security rules',
    description: 'Inspect the small set of local demonstration rules and toggle their demo status.',
    summary: 'Rule toggles change only this page’s local state. They are not installed in a SIEM, WAF, identity provider, or model gateway.',
    records: [
      record('RULE-INPUT-01', 'Bounded input validation', 'Length, control-character, and markup-indicator checks for the local tester.', 'Enabled in demo', 'Medium', 'AegisOps rule'),
      record('RULE-AI-02', 'Prompt pattern review', 'Simple phrase matching for selected instruction and secret-disclosure indicators.', 'Enabled in demo', 'Medium', 'AegisOps rule'),
      record('RULE-EXPORT-03', 'CSV formula safety', 'Neutralize spreadsheet formula prefixes when exporting audit rows.', 'Enabled in demo', 'Low', 'AegisOps rule'),
    ],
  },
  'Security Assurance': {
    eyebrow: 'GOVERNANCE / SECURITY ASSURANCE',
    title: 'Security assurance',
    description: 'Track demonstration controls and identify evidence still required for a formal assessment.',
    summary: 'This is not an audit or certification. Framework references are orientation only; applicability and control effectiveness require qualified assessment.',
    records: [
      record('DEMO-CTL-01', 'Input boundaries', 'Local length and pattern checks exist; server-side validation is not implemented.', 'Partial · demo only', 'Medium', 'Code review required'),
      record('NIST-02', 'Incident response', 'A simulated workflow exists; no authorized response connector is configured.', 'Not operational', 'High', 'Backend required'),
      record('OWASP-03', 'Audit integrity', 'Session state can be modified and is not tamper-evident.', 'Not operational', 'High', 'Protected storage required'),
    ],
  },
  Integrations: {
    eyebrow: 'PLATFORM / INTEGRATIONS',
    title: 'Integration status',
    description: 'See the setup state required before external telemetry or response connectors can be represented as live.',
    summary: 'This prototype has not verified or connected a security provider. No external lookup is performed.',
    records: [
      record('INT-01', 'Wazuh / endpoint telemetry', 'Requires an authorized manager endpoint, scoped credentials, and server-side connector.', 'Not configured', 'Low', 'Unavailable'),
      record('INT-02', 'Suricata / Zeek events', 'Requires operator-owned sensors and a secure ingestion adapter.', 'Not configured', 'Low', 'Unavailable'),
      record('INT-03', 'Threat intelligence', 'Requires a selected trusted provider and provenance handling.', 'Not configured', 'Low', 'Unavailable'),
      record('INT-04', 'Identity / EDR response', 'Requires provider integration, server-side policy enforcement, human approval, and audit.', 'Not configured', 'High', 'Unavailable'),
    ],
  },
  Documentation: {
    eyebrow: 'REFERENCE / DOCUMENTATION',
    title: 'Documentation',
    description: 'Read the operational boundaries and production prerequisites for this build.',
    summary: 'Start with the scope and limitations. The current application is a client-side demonstration, not a deployed security service.',
    records: [
      record('DOC-01', 'Architecture and data flows', 'UI state is local to the browser session; no security event is sent to a backend.', 'Current build', 'Low', 'Architecture notes'),
      record('DOC-02', 'Production readiness', 'Requires authentication, server-side authorization, tenant isolation, protected persistence, monitoring, and operational review.', 'Not production ready', 'High', 'Gap assessment'),
      record('DOC-03', 'Authorized use', 'Use only with systems and data you own or have explicit permission to assess.', 'Required', 'Medium', 'Safety boundary'),
    ],
  },
}
