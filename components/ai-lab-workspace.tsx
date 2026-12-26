'use client'

import { BookOpen, ExternalLink, FileDown, FlaskConical, NotebookPen, ShieldCheck } from 'lucide-react'

const notebook = {
  cells: [
    {
      cell_type: 'markdown',
      metadata: {},
      source: [
        '# AegisOps Defensive Security Lab\n',
        '\n',
        'A safe, offline-first starter notebook using fictional records only. It does not scan networks, contact external services, or modify AegisOps data.\n',
        '\n',
        'Run cells manually in Google Colab or Jupyter. Review each cell before execution.'
      ],
    },
    {
      cell_type: 'code',
      execution_count: null,
      metadata: {},
      outputs: [],
      source: [
        'import pandas as pd\n',
        '\n',
        '# Synthetic examples only — these are not AegisOps telemetry.\n',
        'events = pd.DataFrame([\n',
        '    {"event_id": "DEMO-001", "source": "identity", "severity": "high", "status": "new"},\n',
        '    {"event_id": "DEMO-002", "source": "endpoint", "severity": "medium", "status": "reviewed"},\n',
        '    {"event_id": "DEMO-003", "source": "application", "severity": "critical", "status": "new"},\n',
        '    {"event_id": "DEMO-004", "source": "identity", "severity": "low", "status": "closed"},\n',
        '])\n',
        'events'
      ],
    },
    {
      cell_type: 'markdown',
      metadata: {},
      source: ['## 1. Summarize the synthetic queue\n', 'Group by severity and source to understand what is represented in this sample.'],
    },
    {
      cell_type: 'code',
      execution_count: null,
      metadata: {},
      outputs: [],
      source: ['events.groupby(["severity", "source"]).size().rename("count").reset_index()'],
    },
    {
      cell_type: 'markdown',
      metadata: {},
      source: ['## 2. Build a review queue\n', 'This is a prioritization example, not a claim that these events are confirmed detections.'],
    },
    {
      cell_type: 'code',
      execution_count: null,
      metadata: {},
      outputs: [],
      source: [
        'priority = {"critical": 0, "high": 1, "medium": 2, "low": 3}\n',
        'review_queue = events.assign(priority=events["severity"].map(priority))\n',
        'review_queue.sort_values(["priority", "event_id"]).drop(columns="priority")'
      ],
    },
    {
      cell_type: 'markdown',
      metadata: {},
      source: ['## Safe-use reminder\n', 'Use sanitized, authorized sample data only. Do not paste secrets, credentials, private incident evidence, or personal data into a shared notebook.'],
    },
  ],
  metadata: {
    colab: { name: 'AegisOps Defensive Security Lab' },
    kernelspec: { display_name: 'Python 3', language: 'python', name: 'python3' },
    language_info: { name: 'python' },
  },
  nbformat: 4,
  nbformat_minor: 5,
}

export function AiLabWorkspace() {
  const downloadNotebook = () => {
    const blob = new Blob([JSON.stringify(notebook, null, 2)], { type: 'application/x-ipynb+json' })
    const url = URL.createObjectURL(blob)
    const anchor = document.createElement('a')
    anchor.href = url
    anchor.download = 'aegisops-defensive-security-lab.ipynb'
    anchor.click()
    URL.revokeObjectURL(url)
  }

  return (
    <section className="ai-lab-page">
      <div className="ai-assistant-header">
        <div>
          <div className="eyebrow">AI LAB / NOTEBOOK WORKSPACE</div>
          <h1>AI Lab &amp; Notebooks</h1>
          <p>Build reproducible defensive analysis notebooks with free or local tools.</p>
        </div>
        <span className="ai-provider-chip"><span /> SYNTHETIC DATA ONLY</span>
      </div>

      <div className="ai-lab-notice">
        <ShieldCheck size={18} />
        <div><strong>Safe execution boundary</strong><p>Notebooks are downloaded to your device and executed in the notebook service you choose. AegisOps does not host a Jupyter server or execute uploaded code. Use authorized, sanitized data only.</p></div>
      </div>

      <div className="ai-lab-grid">
        <article className="ai-lab-card featured">
          <div className="ai-lab-icon"><NotebookPen size={21} /></div>
          <span className="ai-lab-label">STARTER NOTEBOOK</span>
          <h2>AegisOps Defensive Security Lab</h2>
          <p>A beginner-friendly Python notebook with fictional security events, pandas grouping, severity prioritization, and review-queue analysis.</p>
          <button className="ai-send-button" type="button" onClick={downloadNotebook}><FileDown size={15} /> Download .ipynb starter</button>
          <small>No API key is needed to download or run the synthetic notebook.</small>
        </article>

        <article className="ai-lab-card">
          <div className="ai-lab-icon"><FlaskConical size={21} /></div>
          <span className="ai-lab-label">HOSTED NOTEBOOK</span>
          <h2>Google Colab</h2>
          <p>Open a hosted Jupyter environment. Download the starter first, then use File → Upload notebook in Colab.</p>
          <a className="ai-lab-link" href="https://colab.research.google.com/" target="_blank" rel="noreferrer">Open Google Colab <ExternalLink size={14} /></a>
          <small>Free compute is quota-limited and not guaranteed; sessions can terminate.</small>
        </article>

        <article className="ai-lab-card">
          <div className="ai-lab-icon"><BookOpen size={21} /></div>
          <span className="ai-lab-label">LOCAL NOTEBOOK</span>
          <h2>Jupyter</h2>
          <p>Run notebooks locally using Python and Jupyter. Your data and runtime stay under your own device administration.</p>
          <a className="ai-lab-link" href="https://jupyter.org/try" target="_blank" rel="noreferrer">Try Jupyter <ExternalLink size={14} /></a>
          <small>Local installation uses your computer resources; no hosted GPU is included.</small>
        </article>
      </div>

      <div className="ai-lab-footnote">Google Colab and Jupyter are external services. Their availability, quotas, and terms are set by their providers, not AegisOps.</div>
    </section>
  )
}
