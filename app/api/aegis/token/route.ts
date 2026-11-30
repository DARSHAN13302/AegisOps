import { NextResponse } from 'next/server'
import { createApiAccessToken } from '@/lib/server/api-token'
import { getTenantContext } from '@/lib/server/tenant-context'

export async function GET() {
  try {
    const context = await getTenantContext()
    if (!context) return NextResponse.json({ error: 'Authentication required.' }, { status: 401 })

    const token = createApiAccessToken(context.user.id, context.tenant.id, context.session.id)
    return NextResponse.json(
      { ...token, tokenType: 'Bearer' },
      { headers: { 'Cache-Control': 'no-store, max-age=0', Pragma: 'no-cache' } },
    )
  } catch {
    return NextResponse.json({ error: 'API authorization is temporarily unavailable.' }, { status: 503 })
  }
}
