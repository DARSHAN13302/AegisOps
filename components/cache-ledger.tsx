'use client'

import { useCallback, useEffect, useMemo, useState } from 'react'
import { Activity, Database, HardDrive, RefreshCw, Search, ShieldCheck, Trash2 } from 'lucide-react'

type CacheEntry = {
  id: string
  namespace: string
  cacheKey: string
  version: number
  hitCount: number
  missCount: number
  cacheBytes: number
  createdAt: string
  updatedAt: string
  lastAccessedAt: string
  expiresAt: string
  status: 'active' | 'expired'
}

type CacheStats = {
  entriesShown: number
  activeEntries: number
  expiredEntries: number
  hits: number
  misses: number
  hitRatePercent: number
  storedBytes: number
  sampleLimit: number
}

type CacheSnapshot = { data: CacheEntry[]; stats: CacheStats }

const emptyStats: CacheStats = {
  entriesShown: 0,
  activeEntries: 0,
  expiredEntries: 0,
  hits: 0,
  misses: 0,
  hitRatePercent: 0,
  storedBytes: 0,
  sampleLimit: 100,
}

function formatBytes(bytes: number): string {
  if (bytes < 1024) return bytes + ' B'
  if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(1) + ' KB'
  return (bytes / (1024 * 1024)).toFixed(1) + ' MB'
}

function formatDate(value: string): string {
  const date = new Date(value)
  return Number.isNaN(date.getTime()) ? 'Unknown' : date.toLocaleString()
}

export function CacheLedger() {
  const [snapshot, setSnapshot] = useState<CacheSnapshot>({ data: [], stats: emptyStats })
  const [loading, setLoading] = useState(true)
  const [working, setWorking] = useState(false)
  const [query, setQuery] = useState('')
  const [message, setMessage] = useState('')
  const [error, setError] = useState('')

  const refresh = useCallback(async () => {
    setLoading(true)
    setError('')
    try {
      const response = await fetch('/api/aegis/cache', { cache: 'no-store' })
      const payload = await response.json()
      if (!response.ok) throw new Error(payload.error || 'Unable to load cache metadata.')
      setSnapshot({
        data: Array.isArray(payload.data) ? payload.data : [],
        stats: payload.stats ?? emptyStats,
      })
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'Unable to load cache metadata.')
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => { void refresh() }, [refresh])

  const filtered = useMemo(() => snapshot.data.filter((entry) => {
    const searchable = (entry.namespace + ' ' + entry.cacheKey).toLowerCase()
    return searchable.includes(query.trim().toLowerCase())
  }), [snapshot.data, query])

  const runAction = async (action: 'invalidate' | 'purge-expired', entryId?: string) => {
    setWorking(true)
    setError('')
    setMessage('')
    try {
      const response = await fetch('/api/aegis/cache', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action, entryId }),
      })
      const payload = await response.json()
      if (!response.ok) throw new Error(payload.error || 'Cache action failed.')
      const removed = payload.data?.removed ?? 0
      setMessage(removed + ' cache entr' + (removed === 1 ? 'y' : 'ies') + ' removed. The action was recorded in the audit ledger.')
      await refresh()
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'Cache action failed.')
    } finally {
      setWorking(false)
    }
  }

  const stats = snapshot.stats

  return (
    <section className="module-workspace" aria-labelledby="cache-ledger-heading">
      <div className="section-title module-title">
        <div>
          <div className="eyebrow">PLATFORM / DATA MANAGEMENT</div>
          <h1 id="cache-ledger-heading">Cache ledger</h1>
          <p>Inspect cached workspace summaries, expiry and usage metadata.</p>
        </div>
        <button className="outline-btn" type="button" onClick={() => void refresh()} disabled={loading || working}>
          <RefreshCw size={14} /> Refresh
        </button>
      </div>

      <div className="module-notice" role="note">
        <ShieldCheck size={17} aria-hidden="true" />
        <div>
          <strong>Cache is not your audit history</strong>
          <p>Cache entries are short-lived working copies. This screen shows metadata only, never cached values. Invalidation actions are written to the durable audit ledger.</p>
        </div>
      </div>

      <div className="metric-grid">
        <div className="panel metric"><div className="metric-top"><span>Active entries</span><Database size={17} /></div><div className="metric-value">{stats.activeEntries}</div><div className="metric-foot">Current workspace · latest {stats.sampleLimit}</div></div>
        <div className="panel metric"><div className="metric-top"><span>Cache hit rate</span><Activity size={17} /></div><div className="metric-value">{stats.hitRatePercent}%</div><div className="metric-foot">{stats.hits} hits · {stats.misses} misses</div></div>
        <div className="panel metric"><div className="metric-top"><span>Stored cache data</span><HardDrive size={17} /></div><div className="metric-value">{formatBytes(stats.storedBytes)}</div><div className="metric-foot">Active entries only</div></div>
      </div>

      <div className="panel events-card">
        <div className="card-heading">
          <div><h2>Cache entries</h2><p>Namespace, key and lifecycle metadata. Cached payloads are not exposed.</p></div>
          <button className="outline-btn" type="button" onClick={() => void runAction('purge-expired')} disabled={working || stats.expiredEntries === 0}>
            <Trash2 size={14} /> Purge expired ({stats.expiredEntries})
          </button>
        </div>
        <label className="module-search"><Search size={14} aria-hidden="true" /><span className="sr-only">Search cache entries</span><input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search namespace or key" /></label>
        {loading ? <div className="module-empty"><Database size={20} /><strong>Loading cache metadata…</strong></div> : filtered.length === 0 ? (
          <div className="module-empty"><Database size={20} /><strong>No cache entries found</strong><span>The dashboard creates a short-lived summary entry after it loads.</span></div>
        ) : (
          <div className="table-scroll">
            <table className="events-table">
              <thead><tr><th>NAMESPACE</th><th>KEY</th><th>STATUS</th><th>HITS / MISSES</th><th>SIZE</th><th>EXPIRES</th><th>ACTION</th></tr></thead>
              <tbody>
                {filtered.map((entry) => (
                  <tr key={entry.id}>
                    <td><b>{entry.namespace}</b><small>v{entry.version}</small></td>
                    <td>{entry.cacheKey}</td>
                    <td><span className={'severity-label ' + (entry.status === 'active' ? 'low' : 'medium')}><span />{entry.status}</span></td>
                    <td>{entry.hitCount} / {entry.missCount}</td>
                    <td>{formatBytes(entry.cacheBytes)}</td>
                    <td>{formatDate(entry.expiresAt)}</td>
                    <td><button className="outline-btn" type="button" onClick={() => void runAction('invalidate', entry.id)} disabled={working}>Invalidate</button></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {message && <p className="module-feedback" role="status">{message}</p>}
      {error && <p className="module-feedback danger-text" role="alert">{error}</p>}
      <p className="module-footnote">The current MVP uses PostgreSQL-backed cache entries with TTL. It is suitable for small metadata and summaries, not high-throughput hot-cache workloads. Redis or Valkey can be introduced as a separate cache tier when scale requires it.</p>
    </section>
  )
}
