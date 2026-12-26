import { NextResponse } from 'next/server'
import {
  buildAssistantInput,
  buildAssistantSystemInstruction,
  isAssistantMode,
  normalizeAssistantHistory,
  normalizeAssistantMessage,
} from '@/lib/aegisops-assistant'
import { getTenantContext } from '@/lib/server/tenant-context'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

type JsonObject = Record<string, unknown>

// Instance-local safety throttle only. A shared gateway/Redis limiter is required
// before multi-instance public deployment.
const requestWindows = new Map<string, { startedAt: number; count: number }>()
const WINDOW_MS = 5 * 60 * 1000
const MAX_REQUESTS_PER_WINDOW = 12
const MAX_BODY_BYTES = 16 * 1024

function checkLocalRateLimit(userId: string): boolean {
  const now = Date.now()
  if (requestWindows.size > 5000) {
    for (const [key, value] of requestWindows) {
      if (now - value.startedAt >= WINDOW_MS) requestWindows.delete(key)
    }
  }
  const current = requestWindows.get(userId)
  if (!current || now - current.startedAt >= WINDOW_MS) {
    requestWindows.set(userId, { startedAt: now, count: 1 })
    return true
  }
  if (current.count >= MAX_REQUESTS_PER_WINDOW) return false
  current.count += 1
  return true
}

const DEFAULT_MODEL = 'gemini-3.1-flash-lite'
const ALLOWED_MODELS = new Set([
  'gemini-3.1-flash-lite',
  'gemini-3.5-flash-lite',
])

function getModel() {
  const configured = process.env.GEMINI_MODEL?.trim()
  // Keep this endpoint on the currently listed Free Tier models. An unknown
  // model name falls back instead of accidentally selecting a paid model.
  return configured && ALLOWED_MODELS.has(configured) ? configured : DEFAULT_MODEL
}

function extractOutputText(value: unknown): string {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return ''
  const response = value as JsonObject
  if (typeof response.output_text === 'string') return response.output_text.trim()

  const steps = Array.isArray(response.steps) ? response.steps : []
  const textParts: string[] = []
  for (const step of steps) {
    if (!step || typeof step !== 'object' || Array.isArray(step)) continue
    const item = step as JsonObject
    if (item.type !== 'model_output' || !Array.isArray(item.content)) continue
    for (const block of item.content) {
      if (!block || typeof block !== 'object' || Array.isArray(block)) continue
      const text = (block as JsonObject).text
      if (typeof text === 'string') textParts.push(text)
    }
  }
  return textParts.join('\n').trim()
}

function providerError(status: number) {
  if (status === 429) {
    return NextResponse.json(
      { error: 'The Gemini quota or rate limit was reached. Wait before retrying; no AegisOps records were changed.' },
      { status: 429, headers: { 'Cache-Control': 'no-store' } },
    )
  }
  if (status === 401 || status === 403) {
    return NextResponse.json(
      { error: 'Gemini rejected the key or this project is not eligible for the API Free Tier. Check AI Studio project eligibility; do not enable billing unless you choose to.' },
      { status: 503, headers: { 'Cache-Control': 'no-store' } },
    )
  }
  if (status === 400) {
    return NextResponse.json(
      { error: 'Gemini rejected the request format or model configuration. Check GEMINI_MODEL and the provider API version.' },
      { status: 502, headers: { 'Cache-Control': 'no-store' } },
    )
  }
  return NextResponse.json(
    { error: 'Gemini could not complete this request. Try again later or use a local model in the AI Lab.' },
    { status: 502, headers: { 'Cache-Control': 'no-store' } },
  )
}

export async function GET() {
  const context = await getTenantContext().catch(() => null)
  if (!context) {
    return NextResponse.json({ error: 'Authentication required.' }, { status: 401, headers: { 'Cache-Control': 'no-store' } })
  }

  return NextResponse.json({
    configured: Boolean(process.env.GEMINI_API_KEY),
    model: getModel(),
    provider: 'Google Gemini API',
    requestStorage: 'store:false',
    assistantMode: 'advisory-read-only',
  }, { headers: { 'Cache-Control': 'no-store' } })
}

export async function POST(request: Request) {
  const context = await getTenantContext().catch(() => null)
  if (!context) {
    return NextResponse.json({ error: 'Authentication required.' }, { status: 401, headers: { 'Cache-Control': 'no-store' } })
  }

  const announcedLength = Number(request.headers.get('content-length') || 0)
  if (Number.isFinite(announcedLength) && announcedLength > MAX_BODY_BYTES) {
    return NextResponse.json({ error: 'Request is too large.' }, { status: 413, headers: { 'Cache-Control': 'no-store' } })
  }

  let rawBody: string
  try {
    rawBody = await request.text()
  } catch {
    return NextResponse.json({ error: 'Request body could not be read.' }, { status: 400, headers: { 'Cache-Control': 'no-store' } })
  }
  if (new TextEncoder().encode(rawBody).byteLength > MAX_BODY_BYTES) {
    return NextResponse.json({ error: 'Request is too large.' }, { status: 413, headers: { 'Cache-Control': 'no-store' } })
  }

  let body: unknown
  try {
    body = JSON.parse(rawBody)
  } catch {
    return NextResponse.json({ error: 'Request body must be valid JSON.' }, { status: 400, headers: { 'Cache-Control': 'no-store' } })
  }
  if (!body || typeof body !== 'object' || Array.isArray(body)) {
    return NextResponse.json({ error: 'A message object is required.' }, { status: 400, headers: { 'Cache-Control': 'no-store' } })
  }

  const payload = body as JsonObject
  const message = normalizeAssistantMessage(payload.message, 2400)
  const mode = payload.mode
  if (!message || !isAssistantMode(mode)) {
    return NextResponse.json({ error: 'Choose a valid assistant role and enter a message under 2,400 characters.' }, { status: 400, headers: { 'Cache-Control': 'no-store' } })
  }

  if (!checkLocalRateLimit(context.user.id)) {
    return NextResponse.json(
      { error: 'Assistant request limit reached for this instance. Wait five minutes and try again.' },
      { status: 429, headers: { 'Cache-Control': 'no-store' } },
    )
  }

  const apiKey = process.env.GEMINI_API_KEY
  if (!apiKey) {
    return NextResponse.json(
      { error: 'AI is not connected. Add GEMINI_API_KEY as a server-side environment secret; never expose it in browser code. Other AegisOps features remain available.' },
      { status: 503, headers: { 'Cache-Control': 'no-store' } },
    )
  }

  const history = normalizeAssistantHistory(payload.history)
  const input = buildAssistantInput(history, message)
  const model = getModel()

  let providerResponse: Response
  try {
    providerResponse = await fetch('https://generativelanguage.googleapis.com/v1beta/interactions', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-goog-api-key': apiKey,
      },
      body: JSON.stringify({
        model,
        input,
        system_instruction: buildAssistantSystemInstruction(mode),
        generation_config: {
          temperature: 0.2,
          max_output_tokens: 1200,
        },
        store: false,
      }),
      signal: AbortSignal.timeout(30_000),
      cache: 'no-store',
    })
  } catch {
    return NextResponse.json(
      { error: 'Gemini could not be reached before the 30-second request deadline.' },
      { status: 504, headers: { 'Cache-Control': 'no-store' } },
    )
  }

  if (!providerResponse.ok) return providerError(providerResponse.status)

  let result: unknown
  try {
    result = await providerResponse.json()
  } catch {
    return NextResponse.json({ error: 'Gemini returned an unreadable response.' }, { status: 502, headers: { 'Cache-Control': 'no-store' } })
  }

  const responseStatus = result && typeof result === 'object' && !Array.isArray(result)
    ? (result as JsonObject).status
    : undefined
  if (typeof responseStatus === 'string' && responseStatus !== 'completed') {
    return NextResponse.json(
      { error: 'Gemini did not complete this interaction. No AegisOps records were changed; try again later.' },
      { status: 502, headers: { 'Cache-Control': 'no-store' } },
    )
  }

  const answer = extractOutputText(result)
  if (!answer) {
    return NextResponse.json({ error: 'Gemini returned no completed text output.' }, { status: 502, headers: { 'Cache-Control': 'no-store' } })
  }

  return NextResponse.json({
    answer: answer.slice(0, 12000),
    model,
    mode,
    dataMode: 'stateless-no-provider-storage',
  }, { headers: { 'Cache-Control': 'no-store' } })
}
