import Link from 'next/link'

const metrics = [
  { label: 'Monitored assets', value: '128', note: 'Illustrative inventory' },
  { label: 'Security events', value: '42', note: 'Sample analyst queue' },
  { label: 'Open incidents', value: '06', note: 'Simulated response cases' },
  { label: 'Critical alerts', value: '03', note: 'Synthetic priorities' },
]

const events = [
  { id: 'EVT-2048', title: 'Unusual privileged account activity', source: 'Identity monitoring', severity: 'High', status: 'Triage' },
  { id: 'EVT-2047', title: 'Endpoint protection reported a policy drift', source: 'Endpoint security', severity: 'Medium', status: 'Review' },
  { id: 'EVT-2046', title: 'External asset exposed a test service', source: 'Attack surface review', severity: 'High', status: 'Investigating' },
]

const capabilities = [
  ['Asset inventory', 'Maintain a scoped inventory of systems and their criticality.'],
  ['Event intake', 'Record analyst-submitted observations with source and severity.'],
  ['Incident workflow', 'Organise triage, investigation, containment planning and review.'],
  ['Audit trail', 'Track user actions and operational changes for accountability.'],
]

export default function DemoPage() {
  return (
    <main className="min-h-screen bg-[#080f1c] px-4 py-8 text-[#e5edf7] sm:px-8">
      <div className="mx-auto max-w-7xl">
        <header className="flex flex-wrap items-center justify-between gap-4 border-b border-[#243248] pb-6">
          <Link href="/sign-in" className="inline-flex items-center gap-2 text-lg font-semibold"><span className="grid size-9 place-items-center rounded-lg bg-[#20c9b2] text-[#05211f]">A</span>AegisOps</Link>
          <div className="flex items-center gap-3"><span className="rounded-full border border-amber-400/40 bg-amber-400/10 px-3 py-1 text-xs font-semibold text-amber-200">READ-ONLY DEMO · SYNTHETIC DATA</span><Link href="/sign-in" className="rounded-lg bg-[#20c9b2] px-4 py-2 text-sm font-semibold text-[#05211f]">Sign in</Link></div>
        </header>

        <section className="py-10">
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[#20c9b2]">Security operations, in one workspace</p>
          <h1 className="mt-3 max-w-3xl text-3xl font-semibold tracking-tight sm:text-5xl">A clearer operational picture for lean security teams.</h1>
          <p className="mt-4 max-w-3xl text-base leading-7 text-[#9aa9bb]">AegisOps brings asset context, analyst-submitted security events, incident workflows and audit history into a tenant-scoped workspace. Explore this sample without creating an account.</p>
        </section>

        <section aria-label="Sample security metrics" className="grid grid-cols-2 gap-3 lg:grid-cols-4">
          {metrics.map(item => <article key={item.label} className="rounded-xl border border-[#243248] bg-[#101b2d] p-5"><p className="text-sm text-[#9aa9bb]">{item.label}</p><p className="mt-3 text-3xl font-semibold">{item.value}</p><p className="mt-2 text-xs text-[#75869b]">{item.note}</p></article>)}
        </section>

        <section className="mt-8 grid gap-6 lg:grid-cols-[1.4fr_1fr]">
          <div className="rounded-xl border border-[#243248] bg-[#101b2d] p-5 sm:p-6">
            <div className="mb-5 flex items-center justify-between gap-3"><div><h2 className="text-lg font-semibold">Event triage queue</h2><p className="mt-1 text-sm text-[#9aa9bb]">Example records · not connected to live telemetry</p></div><span className="text-xs text-[#20c9b2]">SAMPLE FEED</span></div>
            <div className="space-y-3">
              {events.map(event => <article key={event.id} className="rounded-lg border border-[#304058] bg-[#0a1421] p-4"><div className="flex flex-wrap items-center justify-between gap-2"><span className="font-mono text-xs text-[#8da0b7]">{event.id}</span><span className={`rounded-full px-2 py-1 text-xs ${event.severity === 'High' ? 'bg-rose-400/10 text-rose-300' : 'bg-amber-400/10 text-amber-200'}`}>{event.severity}</span></div><h3 className="mt-2 font-medium">{event.title}</h3><div className="mt-2 flex flex-wrap gap-3 text-xs text-[#8da0b7]"><span>{event.source}</span><span>Workflow: {event.status}</span></div></article>)}
            </div>
          </div>
          <div className="rounded-xl border border-[#243248] bg-[#101b2d] p-5 sm:p-6">
            <h2 className="text-lg font-semibold">What the MVP demonstrates</h2>
            <div className="mt-5 space-y-5">{capabilities.map(([title, description], index) => <div key={title} className="flex gap-3"><span className="grid size-7 shrink-0 place-items-center rounded-lg bg-[#163a3a] text-xs font-semibold text-[#64e0d0]">{index + 1}</span><div><h3 className="text-sm font-semibold">{title}</h3><p className="mt-1 text-sm leading-6 text-[#9aa9bb]">{description}</p></div></div>)}</div>
            <div className="mt-7 border-t border-[#243248] pt-5"><p className="text-xs leading-5 text-[#75869b]">Prototype boundary: sample metrics and events are illustrative. This demo does not run endpoint agents, ingest live logs, execute containment, or make automated threat decisions. Protected APIs still require a real authenticated session.</p><Link href="/sign-up" className="mt-5 inline-flex h-11 w-full items-center justify-center rounded-lg bg-[#20c9b2] px-4 text-sm font-semibold text-[#05211f]">Create a secure workspace</Link></div>
          </div>
        </section>
      </div>
    </main>
  )
}
