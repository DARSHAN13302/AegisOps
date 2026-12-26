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

// Best-effort per-process guard. A shared rate-limit store/gateway is still required
// before public multi-instance deployment.
const requestWindows = new Map<string, { startedAt: number; count: number }>()
const WINDOW_MS = 5 * 60 * 1000
const MAX_REQUESTS_PER_WINDOW = 12

function checkLocalRateLimit(userId: string): boolean {
  const now = Date.now()
  const current = requestWindows.get(userId)
  if (!current || now - current.startedAt >= WINDOW_MS) {
    requestWindows.set(userId, { startedAt: now, count: 1 })
    return true
  }
  if (current.count >= MAX_REQUESTS_PER_WINDOW) return false
  current.count += 1
  return true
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

function apiFailure(status: number) {
  if (status === 429) {
    return NextResponse.json(
      { error: 'The provider free-tier limit has been reached or rate-limited. Try again later; no AegisOps records were changed.' },
      { status: 429, headers: { 'Cache-Control': 'no-store' } },
    )
  }
  if (status === 401 || status === 403) {
    return NextResponse.json(
      { error: 'The Gemini key was rejected or this project is not eligible for the selected API tier. Check the server-side Gemini API configuration.' },
      { status: 503, headers: { 'Cache-Control': 'no-store' } },
    )
  }
  return NextResponse.json(
    { error: 'The AI provider could not complete this request. Check the server configuration and try again.' },
    { status: 502, headers: { 'Cache-Control': 'no-store' } },
  )
}

export async function POST(request: Request) {
  const context = await getTenantContext().catch(() => null)
  if (!context) {
    return NextResponse.json({ error: 'Authentication required.' }, { status: 401 })
  }

  if (!checkLocalRateLimit(context.user.id)) {
    return NextResponse.json(
      { error: 'Assistant request limit reached for this instance. Wait five minutes and try again.' },
      { status: 429, headers: { 'Cache-Control': 'no-store' } },
    )
  }

  let body: unknown
  try {
    body = await request.json()
  } catch {
    return NextResponse.json({ error: 'Request body must be valid JSON.' }, { status: 400 })
  }
  if (!body || typeof body !== 'object' || Array.isArray(body)) {
    return NextResponse.json({ error: 'A message object is required.' }, { status: 400 })
  }

  const payload = body as JsonObject
  const message = normalizeAssistantMessage(payload.message, 2400)
  const mode = payload.mode
  if (!message || !isAssistantMode(mode)) {
    return NextResponse.json({ error: 'Choose a valid assistant role and enter a message under 2,400 characters.' }, { status: 400 })
  }

  const apiKey = process.env.GEMINI_API_KEY
  if (!apiKey) {
    return NextResponse.json(
      { error: 'AI is not connected yet. Add GEMINI_API_KEY as a server-side environment secret. The rest of AegisOps remains available.' },
      { status: 503, headers: { 'Cache-Control': 'no-store' } },
    )
  }

  const history = normalizeAssistantHistory(payload.history)
  const input = buildAssistantInput(history, message)
  const model = process.env.GEMINI_MODEL || 'gemini-3.1-flash-lite'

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
        // Do not store conversations on the Gemini side. UI history exists only
        // in the current browser component state.
        store: false,
      }),
      signal: AbortSignal.timeout(30_000),
      cache: 'no-store',
    })
  } catch {
    return NextResponse.json(
      { error: 'The AI provider could not be reached before the request timed out.' },
      { status: 504, headers: { 'Cache-Control': 'no-store' } },
    )
  }

  if (!providerResponse.ok) return apiFailure(providerResponse.status)

  let result: unknown
  try {
    result = await providerResponse.json()
  } catch {
    return NextResponse.json({ error: 'The AI provider returned an unreadable response.' }, { status: 502 })
  }

  const answer = extractOutputText(result)
  if (!answer) {
    return NextResponse.json({ error: 'The AI provider returned no text answer.' }, { status: 502 })
  }

  return NextResponse.json({
    answer: answer.slice(0, 12000),
    model,
    mode,
    dataMode: 'stateless-no-provider-storage',
  }, { headers: { 'Cache-Control': 'no-store' } })
}
