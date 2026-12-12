'use client'

import { useCallback, useEffect, useState } from 'react'
import { Activity, Database, Plus, RefreshCw, ShieldAlert } from 'lucide-react'

type ResourceKind = 'asset' | 'event' | 'incident'
type RecordRow = Record<string, string | number | null>
type Snapshot = { assets: RecordRow[]; events: RecordRow[]; incidents: RecordRow[] }

const emptySnapshot: Snapshot = { assets: [], events: [], incidents: [] }

export function PersistedOperations() {
  const [snapshot, setSnapshot] = useState<Snapshot>(emptySnapshot)
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [kind, setKind] = useState<ResourceKind>('asset')
  const [message, setMessage] = useState('')
  const [error, setError] = useState('')
  const [name, setName] = useState('')
  const [assetType, setAssetType] = useState('workstation')
  const [hostname, setHostname] = useState('')
  const [title, setTitle] = useState('')
  const [description, setDescription] = useState('')
  const [severity, setSeverity] = useState('medium')
  const [category, setCategory] = useState('endpoint')
  const [source, setSource] = useState('manual-analyst-entry')

  const refresh = useCallback(async () => {
    setLoading(true)
    setError('')
    try {
      const response = await fetch('/api/aegis/records', { cache: 'no-store' })
      const payload = await response.json()
      if (!response.ok) throw new Error(payload.error ?? 'Unable to load persisted records.')
      setSnapshot(payload.data ?? emptySnapshot)
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'Unable to load persisted records.')
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => { void refresh() }, [refresh])

  const submit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    setSaving(true)
    setError('')
    setMessage('')
    const payload = kind === 'asset'
      ? { kind, name, assetType, hostname: hostname || undefined, status: 'unknown', criticality: severity }
      : kind === 'event'
        ? { kind, title, description, severity, category, source, occurredAt: new Date().toISOString(), metadata: { source_system: source, event_type: category } }
        : { kind, title, description, severity }

    try {
      const response = await fetch('/api/aegis/records', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      })
      const result = await response.json()
      if (!response.ok) throw new Error(result.error ?? 'Record could not be saved.')
      setMessage(`${kind} saved with audit trail · ${result.correlationId}`)
      setName('')
      setHostname('')
      setTitle('')
      setDescription('')
      await refresh()
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'Record could not be saved.')
    } finally {
      setSaving(false)
    }
  }

  const rows = [
    { title: 'Assets', hint: 'Registered workspace assets', items: snapshot.assets, empty: 'No assets have been registered.' },
    { title: 'Security events', hint: 'Persisted analyst-submitted events; not sensor detections', items: snapshot.events, empty: 'No security events have been recorded.' },
    { title: 'Incidents', hint: 'Persisted incident records', items: snapshot.incidents, empty: 'No incidents have been created.' },
  ]

  return <section className="persisted-operations">
    <div className="section-title">
      <div><div className="eyebrow">WORKSPACE / PERSISTENT OPERATIONS</div><h1>Operations records</h1><p>Authenticated, tenant-scoped records stored in the AegisOps database.</p></div>
      <button className="outline-btn" onClick={() => void refresh()} disabled={loading}><RefreshCw size={14}/> Refresh</button>
    </div>
    <div className="demo-banner"><span className="demo-icon"><Database size={15}/></span><span><b>Persistence boundary</b> — these records are saved to your signed-in workspace and audit logged. They are manually submitted records, not live endpoint, network or SIEM detections.</span></div>
    <div className="metric-grid">
      <div className="panel metric"><div className="metric-top"><span>Persisted assets</span><Database size={17}/></div><div className="metric-value">{snapshot.assets.length}</div><div className="metric-foot">Latest 50 records</div></div>
      <div className="panel metric"><div className="metric-top"><span>Persisted events</span><Activity size={17}/></div><div className="metric-value">{snapshot.events.length}</div><div className="metric-foot">Analyst-submitted</div></div>
      <div className="panel metric"><div className="metric-top"><span>Incidents</span><ShieldAlert size={17}/></div><div className="metric-value">{snapshot.incidents.length}</div><div className="metric-foot">Latest 50 records</div></div>
    </div>
    <div className="panel tool-card">
      <div className="card-heading"><div><h2>Create persistent record</h2><p>All writes are authenticated, workspace-scoped and accompanied by an audit record.</p></div><Plus size={18}/></div>
      <form onSubmit={submit} className="persisted-form">
        <label>Record type<select value={kind} onChange={event => setKind(event.target.value as ResourceKind)}><option value="asset">Asset</option><option value="event">Security event</option><option value="incident">Incident</option></select></label>
        {kind === 'asset' ? <>
          <label>Asset name<input value={name} onChange={event => setName(event.target.value)} required maxLength={200} placeholder="e.g. Development workstation"/></label>
          <label>Asset type<input value={assetType} onChange={event => setAssetType(event.target.value)} required maxLength={80}/></label>
          <label>Hostname (optional)<input value={hostname} onChange={event => setHostname(event.target.value)} maxLength={253}/></label>
          <label>Criticality<select value={severity} onChange={event => setSeverity(event.target.value)}><option value="low">Low</option><option value="medium">Medium</option><option value="high">High</option><option value="critical">Critical</option></select></label>
        </> : <>
          <label>Title<input value={title} onChange={event => setTitle(event.target.value)} required maxLength={200} placeholder="Short, factual summary"/></label>
          <label>Description<textarea value={description} onChange={event => setDescription(event.target.value)} required maxLength={2000} rows={3} placeholder="Record observed facts only; avoid secrets and unnecessary personal data."/></label>
          <label>Severity<select value={severity} onChange={event => setSeverity(event.target.value)}><option value="low">Low</option><option value="medium">Medium</option><option value="high">High</option><option value="critical">Critical</option></select></label>
          {kind === 'event' && <>
            <label>Category<input value={category} onChange={event => setCategory(event.target.value)} required maxLength={100}/></label>
            <label>Source label<input value={source} onChange={event => setSource(event.target.value)} required maxLength={100}/></label>
          </>}
        </>}
        <button className="primary-btn" type="submit" disabled={saving}>{saving ? 'Saving…' : <><Plus size={14}/> Save record</>}</button>
      </form>
      {message && <p className="module-feedback" role="status">{message}</p>}
      {error && <p className="module-feedback danger-text" role="alert">{error}</p>}
    </div>
    {rows.map(group => <div className="panel events-card" key={group.title}>
      <div className="card-heading"><div><h2>{group.title}</h2><p>{group.hint}</p></div><span className="healthy-label">{group.items.length} loaded</span></div>
      {loading ? <p>Loading workspace records…</p> : group.items.length === 0 ? <p>{group.empty}</p> : <div className="table-scroll"><table className="events-table"><thead><tr><th>RECORD</th><th>DETAIL</th><th>STATUS / SEVERITY</th><th>CREATED</th></tr></thead><tbody>{group.items.map(item => <tr key={String(item.id)}><td><b>{String(item.title ?? item.name ?? item.id)}</b><small>{String(item.id)}</small></td><td>{String(item.assetType ?? item.category ?? item.description ?? '—')}</td><td>{String(item.status ?? item.severity ?? '—')}</td><td>{String(item.createdAt ?? item.occurredAt ?? '—')}</td></tr>)}</tbody></table></div>}
    </div>)}
  </section>
}
