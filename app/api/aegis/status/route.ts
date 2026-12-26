import { and, count, eq } from 'drizzle-orm'
import { NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { aegisAlerts, aegisAssets, aegisSecurityEvents } from '@/lib/db/schema'
import { getExistingTenantContext } from '@/lib/server/tenant-context'

export async function GET() {
  try {
    const context = await getExistingTenantContext()
    if (!context) return NextResponse.json({ error: 'Authentication required.' }, { status: 401 })

    const [assets, events, alerts] = await Promise.all([
      db.select({ value: count() }).from(aegisAssets).where(and(
        eq(aegisAssets.tenantId, context.tenant.id),
        eq(aegisAssets.userId, context.user.id),
      )),
      db.select({ value: count() }).from(aegisSecurityEvents).where(and(
        eq(aegisSecurityEvents.tenantId, context.tenant.id),
        eq(aegisSecurityEvents.userId, context.user.id),
      )),
      db.select({ value: count() }).from(aegisAlerts).where(and(
        eq(aegisAlerts.tenantId, context.tenant.id),
        eq(aegisAlerts.userId, context.user.id),
      )),
    ])

    return NextResponse.json({
      status: 'connected',
      mode: 'persisted-data',
      tenant: { id: context.tenant.id, name: context.tenant.name, role: context.tenant.role },
      counts: {
        assets: assets[0]?.value ?? 0,
        events: events[0]?.value ?? 0,
        alerts: alerts[0]?.value ?? 0,
      },
    })
  } catch {
    return NextResponse.json({ status: 'unavailable' }, { status: 503 })
  }
}
