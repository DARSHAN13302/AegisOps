import { NextResponse } from 'next/server'
import { auth } from '@/lib/auth'
import { toNextJsHandler } from 'better-auth/next-js'

const handlers = toNextJsHandler(auth)
const hasSecureSecret = () => (process.env.BETTER_AUTH_SECRET?.length ?? 0) >= 32
const insecureConfigResponse = () =>
  NextResponse.json({ error: 'Authentication requires a secure server configuration.' }, { status: 503 })

export async function GET(...args: Parameters<typeof handlers.GET>) {
  if (!hasSecureSecret()) return insecureConfigResponse()
  return handlers.GET(...args)
}

export async function POST(...args: Parameters<typeof handlers.POST>) {
  if (!hasSecureSecret()) return insecureConfigResponse()
  return handlers.POST(...args)
}
