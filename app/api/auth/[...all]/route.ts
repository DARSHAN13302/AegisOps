import { NextResponse } from 'next/server'
import { getAuth } from '@/lib/auth'
import { toNextJsHandler } from 'better-auth/next-js'

type AuthHandlers = ReturnType<typeof toNextJsHandler>

const hasSecureSecret = () =>
  (process.env.BETTER_AUTH_SECRET?.length ?? 0) >= 32

const insecureConfigResponse = () =>
  NextResponse.json(
    { error: 'Authentication requires a secure server configuration.' },
    { status: 503 }
  )

export async function GET(...args: Parameters<AuthHandlers['GET']>) {
  if (!hasSecureSecret()) return insecureConfigResponse()

  const handlers = toNextJsHandler(getAuth())
  return handlers.GET(...args)
}

export async function POST(...args: Parameters<AuthHandlers['POST']>) {
  if (!hasSecureSecret()) return insecureConfigResponse()

  const handlers = toNextJsHandler(getAuth())
  return handlers.POST(...args)
}