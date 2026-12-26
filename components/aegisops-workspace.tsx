'use client'

import { useMemo, useState } from 'react'
import { Check, CheckCircle2, FileSearch, Search, ShieldAlert, ShieldCheck, Upload } from 'lucide-react'
import { extendedModules, type DemoRecord } from '@/lib/aegisops-modules'
import { validateIndicator } from '@/lib/aegisops-security'

type Severity = DemoRecord['severity']

type ModuleWorkspaceProps = {
  moduleName: string
  onAction: (category: string, action: string, resource: string, risk: Severity, description: string) => void
  onAskAssistant: (context: string) => void
}

const incidentStages = ['Detection', 'Triage', 'Investigation', 'Containment plan', 'Recovery', 'Post-incident review']

export function ModuleWorkspace({ moduleName, onAction, onAskAssistant }: ModuleWorkspaceProps) {
  const definition = extendedModules[moduleName]
  const [query, setQuery] = useState('')
  const [reviewed, setReviewed] = useState<Record<string, boolean>>({})
  const [enabledRules, setEnabledRules] = useState<Record<string, boolean>>({})
  const [stage, setStage] = useState(1)
  const [indicatorType, setIndicatorType] = useState('Domain')
  const [indicator, setIndicator] = useState('')
  const [scopeConfirmed, setScopeConfirmed] = useState(false)
  const [indicatorMessage, setIndicatorMessage] = useState('')
  const [fileMessage, setFileMessage] = useState('')

  const records = useMemo(() => definition?.records.filter(record =>
    `${record.id} ${record.title} ${record.detail} ${record.source}`.toLowerCase().includes(query.trim().toLowerCase()),
  ) ?? [], [definition, query])

  if (!definition) return null

  const handleReview = (record: DemoRecord) => {
    const next = !reviewed[record.id]
    setReviewed(current => ({ ...current, [record.id]: next }))
    onAction(moduleName, next ? 'Demo record reviewed' : 'Review reopened', record.id, record.severity, `${record.title} was ${next ? 'marked reviewed' : 'reopened'} in local demo state.`)
  }

  const submitIndicator = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (!scopeConfirmed) {
      setIndicatorMessage('Confirm that you are authorized to investigate this indicator.')
      return
    }
    const error = validateIndicator(indicatorType, indicator)
    if (error) {
      setIndicatorMessage(error)
      return
    }
    setIndicatorMessage(`Format accepted for local review. No lookup or external request was made.`)
    onAction(moduleName, 'Indicator format checked', indicatorType, 'Low', `An authorized-scope indicator passed local ${indicatorType} format validation.`)
  }

  const hashSelectedFile = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.currentTarget.files?.[0]
    event.currentTarget.value = ''
    if (!file) return
    if (file.size > 5 * 1024 * 1024) {
      setFileMessage('Choose a sample file no larger than 5 MB. The file has not been uploaded.')
      return
    }
    if (!globalThis.crypto?.subtle) {
      setFileMessage('Web Crypto is unavailable in this browser context. No file was uploaded.')
      return
    }
    try {
      const digest = await globalThis.crypto.subtle.digest('SHA-256', await file.arrayBuffer())
      const hash = Array.from(new Uint8Array(digest), byte => byte.toString(16).padStart(2, '0')).join('')
      setFileMessage(`Local SHA-256 calculated for a ${file.size.toLocaleString()}-byte sample: ${hash}`)
      onAction(moduleName, 'Local sample hash calculated', 'sample-file', 'Low', `A SHA-256 digest was calculated locally for a ${file.size}-byte sample; the file was not uploaded.`)
    } catch {
      setFileMessage('Unable to read this sample file. No file was uploaded.')
    }
  }

  return (
    <section className="module-workspace" aria-labelledby="module-heading">
      <div className="section-title module-title">
        <div>
          <div className="eyebrow">{definition.eyebrow}</div>
          <h1 id="module-heading">{definition.title}</h1>
          <p>{definition.description}</p>
        </div>
        <span className="demo-chip">DEMO DATA</span>
      </div>

      <div className="module-notice" role="note">
        <ShieldAlert size={17} aria-hidden="true" />
        <div><strong>Simulation boundary</strong><p>{definition.summary}</p></div>
      </div>

      {(moduleName === 'Threat Intelligence' || moduleName === 'Attack Investigation') && (
        <form className="module-tool" onSubmit={submitIndicator}>
          <div className="module-tool-heading"><div><h2>Authorized indicator review</h2><p>Format validation only; no network requests or attribution.</p></div><Search size={18} aria-hidden="true" /></div>
          <div className="module-form-row">
            <label>Indicator type<select value={indicatorType} onChange={event => { setIndicatorType(event.target.value); setIndicatorMessage('') }}><option>Domain</option><option>IPv4</option><option>SHA256</option><option>URL</option></select></label>
            <label>Indicator value<input value={indicator} onChange={event => { setIndicator(event.target.value); setIndicatorMessage('') }} maxLength={2048} placeholder="example.com" required /></label>
          </div>
          <label className="scope-check"><input type="checkbox" checked={scopeConfirmed} onChange={event => setScopeConfirmed(event.target.checked)} />I confirm I am authorized to investigate this indicator.</label>
          <button className="primary-btn" type="submit"><Search size={14} />Validate format</button>
          {indicatorMessage && <><p className="module-feedback" role="status">{indicatorMessage}</p><button className="outline-btn" type="button" onClick={() => onAskAssistant('Explain the local '+indicatorType+' indicator format-check outcome and recommend safe next validation steps. Local result: '+indicatorMessage+'. The raw indicator value was not shared. No lookup or external request was made.') }><ShieldCheck size={14}/>Ask AI to explain the check</button></>}
        </form>
      )}

      {moduleName === 'Digital Forensics' && (
        <div className="module-tool">
          <div className="module-tool-heading"><div><h2>Local sample hash</h2><p>Select a non-sensitive sample file; it stays in this browser.</p></div><FileSearch size={18} aria-hidden="true" /></div>
          <label className="file-picker"><Upload size={15} />Choose sample file<input type="file" onChange={hashSelectedFile} /></label>
          {fileMessage && <><p className="module-feedback" role="status">{fileMessage}</p><button className="outline-btn" type="button" onClick={() => onAskAssistant('Explain the meaning and limitations of a locally calculated SHA-256 sample-file digest. A local digest was calculated for a sample file in the browser; the file was not uploaded. Explain why this is not proof of chain of custody. Do not include the digest or file metadata.') }><ShieldCheck size={14}/>Ask AI to explain SHA-256</button></>}
        </div>
      )}

      {moduleName === 'Incident Response' && (
        <div className="module-tool incident-demo">
          <div className="module-tool-heading"><div><h2>INC-047 · Response lifecycle</h2><p>Local workflow state only; no external response action is executed.</p></div><ShieldCheck size={18} aria-hidden="true" /></div>
          <div className="stage-track" aria-label={`Current incident stage: ${incidentStages[stage]}`}>
            {incidentStages.map((item, index) => <span key={item} className={index <= stage ? 'stage-complete' : ''}>{index + 1}<b>{item}</b></span>)}
          </div>
          <button className="outline-btn" type="button" onClick={() => {
            const next = (stage + 1) % incidentStages.length
            setStage(next)
            onAction(moduleName, 'Demo incident stage advanced', 'INC-047', 'Medium', `Local incident lifecycle moved to ${incidentStages[next]}. No external action was taken.`)
          }}>Advance demo stage</button>
        </div>
      )}

      <div className="module-records-head">
        <div><h2>Workspace records</h2><p>{records.length} synthetic records · all timestamps and statuses are illustrative</p></div>
        <label className="module-search"><Search size={14} aria-hidden="true" /><span className="sr-only">Search records</span><input value={query} onChange={event => setQuery(event.target.value)} placeholder="Search records" /></label>
      </div>
      <div className="module-record-list">
        {records.map(record => {
          const isReviewed = reviewed[record.id] ?? false
          const isRule = moduleName === 'Security Rules'
          const ruleEnabled = enabledRules[record.id] ?? true
          return (
            <article className="module-record" key={record.id}>
              <div className="module-record-main">
                <div className="module-record-id">{record.id} <span className={`severity-label ${record.severity.toLowerCase()}`}><span />{record.severity}</span></div>
                <h3>{record.title}</h3>
                <p>{record.detail}</p>
                <div className="module-record-meta"><span>{record.source}</span><span>{record.status}</span></div>
              </div>
              {isRule ? (
                <button className={`outline-btn ${ruleEnabled ? 'rule-on' : ''}`} type="button" aria-pressed={ruleEnabled} onClick={() => {
                  const next = !ruleEnabled
                  setEnabledRules(current => ({ ...current, [record.id]: next }))
                  onAction(moduleName, next ? 'Demo rule enabled' : 'Demo rule disabled', record.id, 'Low', `${record.title} is ${next ? 'enabled' : 'disabled'} only in local page state.`)
                }}>{ruleEnabled ? <Check size={14} /> : null}{ruleEnabled ? 'Enabled' : 'Disabled'}</button>
              ) : (
                <button className="outline-btn" type="button" aria-pressed={isReviewed} onClick={() => handleReview(record)}>{isReviewed ? <CheckCircle2 size={14} /> : null}{isReviewed ? 'Reviewed' : 'Mark reviewed'}</button>
              )}
            </article>
          )
        })}
        {records.length === 0 && <div className="module-empty"><Search size={20} /><strong>No matching records</strong><span>Try a different search term.</span></div>}
      </div>
      <p className="module-footnote">Status changes are held in temporary browser state and are not persisted or sent to a service.</p>
    </section>
  )
}
