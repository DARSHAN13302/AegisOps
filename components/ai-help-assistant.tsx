'use client'

import { useEffect, useRef, useState } from 'react'
import type { FormEvent } from 'react'
import { Bot, Mic, MicOff, Send, ShieldCheck, Square, Volume2, VolumeX, X } from 'lucide-react'

type Role = 'user' | 'assistant'
type Message = { id: string; role: Role; content: string }
type Mode = 'security-guide' | 'soc-analyst' | 'developer-coach' | 'incident-coach'
type SpeechAlternativeLike = { transcript: string }
type SpeechResultLike = ArrayLike<SpeechAlternativeLike>
type SpeechEventLike = { resultIndex: number; results: ArrayLike<SpeechResultLike> }
type RecognitionLike = {
  lang: string
  interimResults: boolean
  maxAlternatives: number
  onresult: ((event: SpeechEventLike) => void) | null
  onerror: ((event: { error: string }) => void) | null
  onend: (() => void) | null
  start(): void
  stop(): void
  abort(): void
}
type RecognitionConstructor = new () => RecognitionLike

const starters = [
  'Explain the difference between an alert, event, and incident.',
  'Give me a safe first-response checklist for a suspicious login.',
  'Review this code for defensive security issues.',
  'How should I build a tenant-isolation test?',
]

const roleLabels: Record<Mode, string> = {
  'security-guide': 'Security learning guide',
  'soc-analyst': 'SOC analyst coach',
  'developer-coach': 'Secure developer coach',
  'incident-coach': 'Incident response coach',
}

function messageId() {
  return globalThis.crypto?.randomUUID?.() ?? `msg-${Date.now()}-${Math.random().toString(16).slice(2)}`
}

export function AiHelpAssistant({ initialPrompt = '' }: { initialPrompt?: string }) {
  const [mode, setMode] = useState<Mode>('security-guide')
  const [messages, setMessages] = useState<Message[]>([{
    id: 'welcome',
    role: 'assistant',
    content: 'Hello. I am AegisOps Assist. I can explain defensive security concepts, help structure analyst triage, and review secure-development questions. I am advisory and read-only; I do not run scans, execute code, or change records.',
  }])
  const [draft, setDraft] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [voiceState, setVoiceState] = useState<'idle' | 'listening'>('idle')
  const [voiceNote, setVoiceNote] = useState('')
  const [speaking, setSpeaking] = useState(false)
  const [speechLocale, setSpeechLocale] = useState('en-IN')
  const [providerStatus, setProviderStatus] = useState<'checking' | 'configured' | 'needs-key' | 'unavailable'>('checking')
  const [providerModel, setProviderModel] = useState('gemini-3.1-flash-lite')
  const recognitionRef = useRef<RecognitionLike | null>(null)

  useEffect(() => {
    if (initialPrompt.trim()) setDraft(initialPrompt)
  }, [initialPrompt])

  useEffect(() => {
    const controller = new AbortController()
    fetch('/api/aegis/assistant', { method: 'GET', cache: 'no-store', signal: controller.signal })
      .then(async (response) => {
        const payload = await response.json() as { configured?: boolean; model?: string }
        if (!response.ok) throw new Error('Assistant status unavailable')
        setProviderStatus(payload.configured ? 'configured' : 'needs-key')
        if (typeof payload.model === 'string') setProviderModel(payload.model)
      })
      .catch(() => { if (!controller.signal.aborted) setProviderStatus('unavailable') })
    return () => {
      controller.abort()
      recognitionRef.current?.abort()
      if ('speechSynthesis' in window) window.speechSynthesis.cancel()
    }
  }, [])

  const stopSpeaking = () => {
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.cancel()
      setSpeaking(false)
    }
  }

  const speak = (text: string) => {
    if (!('speechSynthesis' in window)) {
      setError('Text-to-speech is not supported in this browser.')
      return
    }
    stopSpeaking()
    const utterance = new SpeechSynthesisUtterance(text.slice(0, 5000))
    utterance.lang = speechLocale
    utterance.rate = 1
    utterance.pitch = 1
    utterance.onend = () => setSpeaking(false)
    utterance.onerror = () => setSpeaking(false)
    setSpeaking(true)
    window.speechSynthesis.speak(utterance)
  }

  const startListening = () => {
    if (!window.isSecureContext && window.location.hostname !== 'localhost') {
      setVoiceNote('Microphone features require a secure HTTPS page. You can still type your question.')
      return
    }
    const speechWindow = window as typeof window & {
      SpeechRecognition?: RecognitionConstructor
      webkitSpeechRecognition?: RecognitionConstructor
    }
    const SpeechRecognitionApi = speechWindow.SpeechRecognition ?? speechWindow.webkitSpeechRecognition
    if (!SpeechRecognitionApi) {
      setVoiceNote('Speech recognition is not available in this browser. You can type instead.')
      return
    }
    try {
      recognitionRef.current?.abort()
      const recognition = new SpeechRecognitionApi()
      recognition.lang = speechLocale
      recognition.interimResults = false
      recognition.maxAlternatives = 1
      recognition.onresult = (event) => {
        const transcript = event.results[event.resultIndex]?.[0]?.transcript?.trim()
        if (transcript) {
          setDraft((current) => current ? `${current} ${transcript}` : transcript)
          setVoiceNote('Transcript added. Review it for accuracy before sending; voice recognition may use a browser-managed service.')
        }
      }
      recognition.onerror = (event) => {
        setVoiceNote(event.error === 'not-allowed'
          ? 'Microphone permission was denied. Enable it for this site or type your question.'
          : `Voice input stopped: ${event.error}.`)
        setVoiceState('idle')
      }
      recognition.onend = () => setVoiceState('idle')
      recognitionRef.current = recognition
      setVoiceNote('Listening. Speech recognition may use a browser-managed recognition service.')
      setVoiceState('listening')
      recognition.start()
    } catch {
      setVoiceState('idle')
      setVoiceNote('Could not start voice recognition. Check browser microphone permissions.')
    }
  }

  const stopListening = () => {
    recognitionRef.current?.stop()
    recognitionRef.current = null
    setVoiceState('idle')
    setVoiceNote('Voice input stopped.')
  }

  const sendMessage = async (event?: FormEvent<HTMLFormElement>, starter?: string) => {
    event?.preventDefault()
    const content = (starter ?? draft).trim()
    if (!content || busy || content.length > 2400) return
    if (recognitionRef.current) {
      recognitionRef.current.stop()
      recognitionRef.current = null
      setVoiceState('idle')
    }

    const userMessage: Message = { id: messageId(), role: 'user', content }
    const history = messages.slice(-8).map(({ role, content: text }) => ({ role, content: text }))
    setMessages((current) => [...current, userMessage])
    setDraft('')
    setBusy(true)
    setError('')
    setVoiceNote('')

    try {
      const response = await fetch('/api/aegis/assistant', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ mode, message: content, history }),
      })
      const payload = await response.json() as { answer?: string; error?: string }
      if (!response.ok || !payload.answer) {
        throw new Error(payload.error || 'Assistant request failed.')
      }
      setMessages((current) => [...current, {
        id: messageId(),
        role: 'assistant',
        content: payload.answer!,
      }])
    } catch (requestError) {
      setError(requestError instanceof Error ? requestError.message : 'Could not reach the assistant.')
    } finally {
      setBusy(false)
    }
  }

  const clearConversation = () => {
    stopSpeaking()
    stopListening()
    setMessages([{
      id: 'welcome',
      role: 'assistant',
      content: 'Conversation cleared. Ask a defensive security or secure-development question to begin again.',
    }])
    setError('')
    setVoiceNote('')
  }

  return (
    <section className="ai-assistant-page">
      <div className="ai-assistant-header">
        <div>
          <div className="eyebrow">AIGUARD / READ-ONLY ASSISTANCE</div>
          <h1>AegisOps Assist</h1>
          <p>Security learning, SOC triage guidance, and secure-development help.</p>
        </div>
        <span className={`ai-provider-chip ${providerStatus}`}><span /> {providerStatus === "checking" ? "CHECKING AI CONFIG" : providerStatus === "configured" ? `GEMINI KEY SET · UNVERIFIED · ${providerModel.toUpperCase()}` : providerStatus === "needs-key" ? "GEMINI KEY REQUIRED" : "AI STATUS UNAVAILABLE"}</span>
      </div>

      {providerStatus === "needs-key" && <div className="ai-setup-strip"><strong>Connect Gemini without exposing your key</strong><p>1. Create a key in <a href="https://aistudio.google.com/apikey" target="_blank" rel="noopener noreferrer">Google AI Studio</a>. 2. Add it as <code>GEMINI_API_KEY</code> in your hosting provider server-side environment variables. 3. Redeploy Preview. Never use a <code>NEXT_PUBLIC_</code> variable or paste the key into this chat.</p></div>}

      <div className="ai-safety-strip">
        <ShieldCheck size={18} />
        <div><strong>Advisory mode — no autonomous actions</strong><span>Do not submit passwords, API keys, private incident evidence, customer data, or confidential production logs. The assistant cannot run scans or modify your workspace.</span></div>
      </div>

      <div className="ai-assistant-shell">
        <div className="ai-assistant-toolbar">
          <div className="ai-mode-group" role="group" aria-label="Assistant role">
            {(Object.keys(roleLabels) as Mode[]).map((item) => (
              <button key={item} type="button" className={mode === item ? 'active' : ''} onClick={() => setMode(item)} aria-pressed={mode === item}>{roleLabels[item]}</button>
            ))}
          </div>
          <button className="ai-clear-button" type="button" onClick={clearConversation}><X size={14} /> Clear chat</button>
        </div>

        <div className="ai-message-list" role="log" aria-live="polite" aria-relevant="additions">
          {messages.map((message) => (
            <article className={`ai-message ${message.role}`} key={message.id}>
              <div className="ai-message-avatar">{message.role === 'assistant' ? <Bot size={17} /> : 'YOU'}</div>
              <div className="ai-message-body">
                <div className="ai-message-meta">{message.role === 'assistant' ? 'AEGISOPS ASSIST' : 'YOU'} <span>{message.role === 'assistant' ? roleLabels[mode] : 'Current session'}</span></div>
                <p>{message.content}</p>
                {message.role === 'assistant' && message.id !== 'welcome' && (
                  <button className="ai-speak-button" type="button" onClick={() => speaking ? stopSpeaking() : speak(message.content)}>
                    {speaking ? <VolumeX size={13} /> : <Volume2 size={13} />}{speaking ? 'Stop reading' : 'Read aloud'}
                  </button>
                )}
              </div>
            </article>
          ))}
          {busy && <div className="ai-thinking"><span /><span /><span /> Preparing a defensive answer…</div>}
        </div>

        {error && <div className="ai-error" role="alert">{error}</div>}
        {voiceNote && <p className="ai-voice-note" role="status">{voiceNote}</p>}

        <div className="ai-starters">
          {starters.map((starter) => <button key={starter} type="button" disabled={busy} onClick={() => void sendMessage(undefined, starter)}>{starter}</button>)}
        </div>

        <form className="ai-composer" onSubmit={(event) => void sendMessage(event)}>
          <label className="sr-only" htmlFor="aegis-assistant-message">Ask AegisOps Assist</label>
          <textarea
            id="aegis-assistant-message"
            value={draft}
            onChange={(event) => setDraft(event.target.value)}
            placeholder="Ask a defensive security or secure coding question…"
            rows={3}
            maxLength={2400}
            disabled={busy}
          />
          <div className="ai-composer-footer">
            <span>{draft.length.toLocaleString()} / 2,400 characters · current tab only</span>
            <div className="ai-voice-controls">
              <label className="sr-only" htmlFor="aegis-voice-language">Voice language</label>
              <select id="aegis-voice-language" className="ai-voice-locale" value={speechLocale} onChange={(event) => setSpeechLocale(event.target.value)} disabled={voiceState === 'listening'}>
                <option value="en-IN">English (India)</option>
                <option value="en-US">English (US)</option>
                <option value="hi-IN">Hindi</option>
                <option value="kn-IN">Kannada</option>
              </select>
              {voiceState === 'listening'
                ? <button type="button" className="ai-voice-button listening" onClick={stopListening}><MicOff size={15} /> Stop mic</button>
                : <button type="button" className="ai-voice-button" onClick={startListening}><Mic size={15} /> Speak</button>}
              <button type="submit" className="ai-send-button" disabled={busy || !draft.trim()}><Send size={15} /> Send</button>
            </div>
          </div>
        </form>
        <p className="ai-provider-disclaimer">Model: {providerModel}. Gemini Free-tier eligibility and quotas are controlled by Google and can change; some projects are not eligible. Free-tier content may be used to improve Google products. Browser speech recognition may use a browser-managed service. Use synthetic or redacted text only.</p>
      </div>
    </section>
  )
}
