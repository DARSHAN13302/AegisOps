'use client'

import { useMemo, useState } from 'react'
import { Database, FileSearch, Search, ShieldAlert } from 'lucide-react'

type DemoKind = 'Assets' | 'Security events' | 'Incidents' | 'Audit history'

type DemoRow = {
  id: string
  name: string
  detail: string
  state: string
  severity: 'Critical' | 'High' | 'Medium' | 'Low'
  updated: string
}

const sampleData: Record<DemoKind, DemoRow[]> = {
  Assets: [
    { id: 'AST-0012', name: 'acme-web-prod-01', detail: 'Cloud workload · 10.20.1.12 · Internet-facing', state: 'Active · sample', severity: 'High', updated: '2026-11-30 10:10 UTC' },
    { id: 'AST-0011', name: 'finance-db-staging', detail: 'Database · 10.20.4.18 · Internal segment', state: 'Unknown posture', severity: 'Critical', updated: '2026-11-30 09:48 UTC' },
    { id: 'AST-0010', name: 'analyst-ws-07', detail: 'Workstation · 192.0.2.24 · Endpoint example', state: 'Not enrolled', severity: 'Medium', updated: '2026-11-30 09:20 UTC' },
    { id: 'AST-0009', name: 'identity-gateway-demo', detail: 'Identity service · 10.20.0.5 · Synthetic asset', state: 'Active · sample', severity: 'High', updated: '2026-11-30 08:42 UTC' },
  ],
  'Security events': [
    { id: 'EVT-28491', name: 'Unsafe input blocked', detail: 'api-gateway · Input validation · /api/profile', state: 'Blocked', severity: 'High', updated: '2026-11-30 10:42 UTC' },
    { id: 'EVT-28490', name: 'Prompt override indicator', detail: 'web-client · Prompt guardrails · assistant/request', state: 'Flagged', severity: 'Medium', updated: '2026-11-30 10:38 UTC' },
    { id: 'EVT-28489', name: 'Policy check passed', detail: 'analyst.jlee · Access control · console/alerts', state: 'Allowed', severity: 'Low', updated: '2026-11-30 10:31 UTC' },
    { id: 'EVT-28488', name: 'Request validated', detail: 'api-gateway · Input validation · /api/search', state: 'Allowed', severity: 'Low', updated: '2026-11-30 10:24 UTC' },
  ],
  Incidents: [
    { id: 'INC-047', name: 'Suspicious account activity', detail: 'Identity · Privileged sign-in sequence · Synthetic case', state: 'Investigation', severity: 'High', updated: '2026-11-30 10:45 UTC' },
    { id: 'INC-046', name: 'Sensitive data request flagged', detail: 'AI security · Prompt guardrail signal · Synthetic case', state: 'Triage', severity: 'Medium', updated: '2026-11-30 10:16 UTC' },
    { id: 'INC-045', name: 'Endpoint policy drift', detail: 'Endpoint · Imported sample finding · Synthetic case', state: 'Containment planned', severity: 'High', updated: '2026-11-30 09:50 UTC' },
  ],
  'Audit history': [
    { id: 'AUD-9104', name: 'Alert acknowledged', detail: 'analyst.mchen · ALR-0192 · Outcome: reviewed', state: 'Recorded', severity: 'Medium', updated: '2026-11-30 10:12 UTC' },
    { id: 'AUD-9103', name: 'Input policy evaluated', detail: 'api-gateway · RULE-INPUT-01 · Outcome: blocked', state: 'Recorded', severity: 'High', updated: '2026-11-30 10:42 UTC' },
    { id: 'AUD-9102', name: 'Prompt check completed', detail: 'web-client · RULE-AI-02 · Outcome: flagged', state: 'Recorded', severity: 'Medium', updated: '2026-11-30 10:38 UTC' },
  ],
}

const kinds: DemoKind[] = ['Assets', 'Security events', 'Incidents', 'Audit history']

export function DemoOperations() {
  const [kind, setKind] = useState<DemoKind>('Assets')
  const [query, setQuery] = useState('')
  const [selected, setSelected] = useState<string | null>(sampleData.Assets[0]?.id ?? null)

  const rows = useMemo(() => sampleData[kind].filter(row =>
    `${row.id} ${row.name} ${row.detail} ${row.state} ${row.severity}`.toLowerCase().includes(query.trim().toLowerCase()),
  ), [kind, query])

  const changeKind = (next: DemoKind) => {
    setKind(next)
    setQuery('')
    setSelected(sampleData[next][0]?.id ?? null)
  }

  return (
    <section className="persisted-operations" aria-labelledby="demo-records-title">
      <div className="section-title">
        <div>
          <div className="eyebrow">WORKSPACE / READ-ONLY SAMPLE DATA</div>
          <h1 id="demo-records-title">Operations records</h1>
          <p>Explore how assets, analyst-submitted events, incidents and audit history are presented together.</p>
        </div>
        <span className="demo-chip">READ-ONLY</span>
      </div>

      <div className="demo-banner" role="note">
        <span className="demo-icon"><Database size={15}/></span>
        <span><b>Isolated demo workspace</b> — these records are synthetic fixtures. Nothing is fetched from or written to a customer database, and no create, update or delete operation is available here.</span>
      </div>

      <div className="metric-grid">
        <div className="panel metric"><div className="metric-top"><span>Sample assets</span><Database size={17}/></div><div className="metric-value">04</div><div className="metric-foot">Illustrative inventory</div></div>
        <div className="panel metric"><div className="metric-top"><span>Sample events</span><FileSearch size={17}/></div><div className="metric-value">04</div><div className="metric-foot">Analyst-submitted examples</div></div>
        <div className="panel metric"><div className="metric-top"><span>Sample incidents</span><ShieldAlert size={17}/></div><div className="metric-value">03</div><div className="metric-foot">Simulated response cases</div></div>
      </div>

      <div className="panel events-card">
        <div className="card-heading">
          <div><h2>Record explorer</h2><p>Switch record types, search the fixture set, and open a record summary.</p></div>
          <span className="healthy-label">Synthetic data</span>
        </div>
        <div className="alert-toolbar" role="tablist" aria-label="Record type">
          {kinds.map(item => <button key={item} type="button" role="tab" aria-selected={kind === item} className={kind === item ? 'primary-btn' : 'outline-btn'} onClick={() => changeKind(item)}>{item}</button>)}
        </div>
        <label className="search-box"><Search size={15}/><span className="sr-only">Search sample records</span><input value={query} onChange={event => setQuery(event.target.value)} placeholder={`Search ${kind.toLowerCase()}…`}/></label>
        {rows.length ? (
          <div className="table-scroll">
            <table className="events-table">
              <thead><tr><th>RECORD</th><th>DETAIL</th><th>STATUS</th><th>SEVERITY</th><th>UPDATED</th></tr></thead>
              <tbody>{rows.map(row => (
                <tr key={row.id} className="event-row" tabIndex={0} aria-expanded={selected === row.id}
                  onClick={() => setSelected(selected === row.id ? null : row.id)}
                  onKeyDown={event => { if (event.key === 'Enter' || event.key === ' ') { event.preventDefault(); setSelected(selected === row.id ? null : row.id) } }}>
                  <td><b>{row.id}</b><small>{row.name}</small></td><td>{row.detail}</td><td>{row.state}</td><td><span className={`severity-label ${row.severity.toLowerCase()}`}><span/>{row.severity}</span></td><td>{row.updated}</td>
                </tr>
              ))}</tbody>
            </table>
          </div>
        ) : <div className="module-empty"><Search size={20}/><strong>No sample records match</strong><span>Try another search term.</span></div>}
        {selected && rows.some(row => row.id === selected) && (
          <div className="demo-banner" role="region" aria-label="Selected record details">
            <span className="demo-icon"><FileSearch size={15}/></span>
            <span><b>{rows.find(row => row.id === selected)?.id} · {rows.find(row => row.id === selected)?.name}</b><br/>{rows.find(row => row.id === selected)?.detail}<br/><small>Selection is temporary browser state only. No server request is made.</small></span>
          </div>
        )}
        <div className="table-footer"><span>Showing {rows.length} of {sampleData[kind].length} sample records</span><span>Demo data · not customer data</span></div>
      </div>
      <p className="module-footnote">The authenticated workspace has separate tenant-scoped persistence and audit APIs. This public demo intentionally excludes those write controls.</p>
    </section>
  )
}
