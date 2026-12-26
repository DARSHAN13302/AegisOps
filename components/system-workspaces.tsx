'use client'

import { useCallback, useEffect, useState } from 'react'
import {
  Activity, BookOpen, CheckCircle2, ExternalLink, FileText, RefreshCw,
  ShieldAlert, ShieldCheck, Unplug,
} from 'lucide-react'

type ApiStatus = {
  status?: string
  mode?: string
  counts?: { assets?: number; events?: number; alerts?: number }
}
type AssistantStatus = {
  configured?: boolean
  model?: string
  provider?: string
  requestStorage?: string
}

type CheckState = 'checking' | 'connected' | 'configured' | 'missing' | 'unavailable'

const documentationLinks = [
  {
    title: 'Project overview',
    description: 'Product scope, implemented foundations, and important limitations.',
    href: 'https://github.com/DARSHAN13302/AegisOps/blob/main/README.md',
  },
  {
    title: 'Architecture',
    description: 'Next.js, Better Auth, Neon persistence, tenant boundaries, and service separation.',
    href: 'https://github.com/DARSHAN13302/AegisOps/blob/main/ARCHITECTURE.md',
  },
  {
    title: 'Security and threat model',
    description: 'Trust boundaries, current controls, threats, and safe-use boundaries.',
    href: 'https://github.com/DARSHAN13302/AegisOps/blob/main/THREAT_MODEL.md',
  },
  {
    title: 'Limitations and roadmap',
    description: 'What is simulated, not connected, not verified, or still required for production.',
    href: 'https://github.com/DARSHAN13302/AegisOps/blob/main/LIMITATIONS.md',
  },
  {
    title: 'Deployment guide',
    description: 'Server-side environment variables, FastAPI separation, and deployment prerequisites.',
    href: 'https://github.com/DARSHAN13302/AegisOps/blob/main/DEPLOYMENT.md',
  },
  {
    title: 'Integration status',
    description: 'Provider connection requirements, authentication, and safe integration design.',
    href: 'https://github.com/DARSHAN13302/AegisOps/blob/main/INTEGRATIONS.md',
  },
]

function IntegrationStatusCard({
  title,
  detail,
  state,
  value,
}: {
  title: string
  detail: string
  state: CheckState
  value?: string
}) {
  const label = state === 'connected' ? 'Connected' : state === 'configured' ? 'Key set · unverified' : state === 'missing' ? 'Not configured' : state === 'checking' ? 'Checking' : 'Unavailable'
  return (
    <article className="integration-status-card">
      <div className="integration-status-top">
        <strong>{title}</strong>
        <span className={`integration-state ${state}`}><i />{label}</span>
      </div>
      <p>{detail}</p>
      {value && <small>{value}</small>}
    </article>
  )
}

export function IntegrationsWorkspace() {
  const [database, setDatabase] = useState<CheckState>('checking')
  const [assistant, setAssistant] = useState<AssistantStatus | null>(null)
  const [counts, setCounts] = useState<ApiStatus['counts']>()
  const [lastChecked, setLastChecked] = useState('')
  const [error, setError] = useState('')
  const [checking, setChecking] = useState(false)

  const refreshStatus = useCallback(async () => {
    setChecking(true)
    setError('')
    const [databaseResult, assistantResult] = await Promise.allSettled([
      fetch('/api/aegis/status', { method: 'GET', cache: 'no-store' }),
      fetch('/api/aegis/assistant', { method: 'GET', cache: 'no-store' }),
    ])

    if (databaseResult.status === 'fulfilled' && databaseResult.value.ok) {
      const data = await databaseResult.value.json() as ApiStatus
      setDatabase(data.status === 'connected' ? 'connected' : 'unavailable')
      setCounts(data.counts)
    } else {
      setDatabase('unavailable')
      setError('The authenticated database status check did not succeed. Sign in again or inspect the server logs.')
    }

    if (assistantResult.status === 'fulfilled' && assistantResult.value.ok) {
      const data = await assistantResult.value.json() as AssistantStatus
      setAssistant(data)
    } else {
      setAssistant(null)
      setError((current) => current || 'The assistant configuration status could not be read.')
    }

    setLastChecked(new Date().toLocaleString())
    setChecking(false)
  }, [])

  useEffect(() => {
    void refreshStatus()
  }, [refreshStatus])

  return (
    <section className="system-workspace">
      <header className="system-workspace-header">
        <div>
          <div className="eyebrow">SYSTEM / CONNECTIVITY</div>
          <h1>Integrations</h1>
          <p>Check the providers and services that are actually configured for this signed-in workspace.</p>
        </div>
        <button className="system-refresh-button" type="button" onClick={() => void refreshStatus()} disabled={checking}>
          <RefreshCw size={15} className={checking ? 'spin' : ''} /> {checking ? 'Checking…' : 'Refresh checks'}
        </button>
      </header>

      <div className="integration-disclaimer"><ShieldAlert size={17} /><span>Only the database and Gemini configuration are checked. A listed service is not considered connected until its authenticated status check succeeds. No integration test sends data to external security providers.</span></div>

      <div className="integration-grid">
        <IntegrationStatusCard
          title="Neon / PostgreSQL"
          detail="Authenticated read-only status endpoint; tenant-scoped aggregate counts."
          state={checking ? 'checking' : database}
          value={counts ? `${counts.assets ?? 0} assets · ${counts.events ?? 0} events · ${counts.alerts ?? 0} alerts` : undefined}
        />
        <IntegrationStatusCard
          title="Gemini API"
          detail="Server-side key presence check only; does not test the provider key. The API key value is never returned."
          state={checking ? 'checking' : assistant?.configured ? 'configured' : assistant ? 'missing' : 'unavailable'}
          value={assistant?.model ? `Model: ${assistant.model} · provider storage: ${assistant.requestStorage ?? 'not reported'}` : undefined}
        />
        <IntegrationStatusCard
          title="FastAPI service"
          detail="Separate backend source exists, but it is not deployed or connected to this web preview."
          state="missing"
          value="No live FastAPI base URL is configured."
        />
        <IntegrationStatusCard
          title="SIEM / EDR / endpoint"
          detail="No provider credentials or authorized telemetry adapters are connected."
          state="missing"
          value="No live alerts, endpoint data, or network events are being ingested."
        />
      </div>

      {error && <p className="system-workspace-error" role="alert">{error}</p>}
      <p className="system-workspace-footnote">Last checked: {lastChecked || 'Not checked yet'}. Status checks use GET requests and do not create or update AegisOps records. Gemini key presence is not proof of a valid key or successful inference.</p>

      <div className="integration-next-steps">
        <div><strong>Configure Gemini</strong><p>Create an eligible API key, then add it as a server-only <code>GEMINI_API_KEY</code> environment variable in the hosting project. Never put it in browser code.</p><a href="https://aistudio.google.com/apikey" target="_blank" rel="noopener noreferrer">Open Google AI Studio API keys <ExternalLink size={13} /></a></div>
        <div><strong>Provider integrations</strong><p>Before adding SIEM or EDR data, define authorized scope, least-privilege credentials, tenant isolation, deduplication, rate limits, audit evidence, and failure handling.</p><a href="https://github.com/DARSHAN13302/AegisOps/blob/main/INTEGRATIONS.md" target="_blank" rel="noopener noreferrer">Read integration prerequisites <ExternalLink size={13} /></a></div>
      </div>
    </section>
  )
}

export function DocumentationWorkspace() {
  return (
    <section className="system-workspace">
      <header className="system-workspace-header">
        <div>
          <div className="eyebrow">SYSTEM / PROJECT KNOWLEDGE</div>
          <h1>Documentation</h1>
          <p>Open the project’s source-controlled architecture, security, deployment, and product-scope documents.</p>
        </div>
        <span className="documentation-count"><BookOpen size={15} /> {documentationLinks.length} project guides</span>
      </header>
      <div className="documentation-grid">
        {documentationLinks.map((item) => (
          <article className="documentation-card" key={item.href}>
            <div className="documentation-card-icon"><FileText size={18} /></div>
            <h2>{item.title}</h2>
            <p>{item.description}</p>
            <a href={item.href} target="_blank" rel="noopener noreferrer">Open document <ExternalLink size={13} /></a>
          </article>
        ))}
      </div>
      <div className="integration-disclaimer"><CheckCircle2 size={17} /><span>External links open a new tab. These documents describe the current MVP and its known limitations; they do not certify production readiness.</span></div>
      <p className="system-workspace-footnote"><Unplug size={13} /> If an external document fails to open, verify you can access the public AegisOps GitHub repository and that your browser does not block new tabs.</p>
    </section>
  )
}
