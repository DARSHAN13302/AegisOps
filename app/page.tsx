import { and, count, eq } from 'drizzle-orm'
import { redirect } from 'next/navigation'
import AegisOps from '@/components/aegis-ops'
import { db } from '@/lib/db'
import { aegisAlerts, aegisAssets, aegisSecurityEvents } from '@/lib/db/schema'
import { getTenantContext } from '@/lib/server/tenant-context'

export const dynamic = 'force-dynamic'

export default async function Page() {
  const context = await getTenantContext()
  if (!context) redirect('/sign-in')

  let persistedCounts: { assets: number; events: number; alerts: number } | null = null
  try {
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
    persistedCounts = {
      assets: assets[0]?.value ?? 0,
      events: events[0]?.value ?? 0,
      alerts: alerts[0]?.value ?? 0,
    }
  } catch {
    persistedCounts = null
  }

  return (
    <AegisOps
      user={{ name: context.user.name, email: context.user.email }}
      persistedCounts={persistedCounts}
    />
  )
}
