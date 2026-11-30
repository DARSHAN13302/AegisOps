import { and, desc, eq } from 'drizzle-orm'
import { NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { aegisAlerts } from '@/lib/db/schema'
import { parsePagination } from '@/lib/server/pagination'
import { getTenantContext } from '@/lib/server/tenant-context'

export async function GET(request: Request) {
  const pagination = parsePagination(request)
  if ('error' in pagination) {
    return NextResponse.json({ error: pagination.error }, { status: 400 })
  }

  try {
    const context = await getTenantContext()
    if (!context) return NextResponse.json({ error: 'Authentication required.' }, { status: 401 })

    const data = await db
      .select({
        id: aegisAlerts.id,
        eventId: aegisAlerts.eventId,
        title: aegisAlerts.title,
        description: aegisAlerts.description,
        severity: aegisAlerts.severity,
        status: aegisAlerts.status,
        createdAt: aegisAlerts.createdAt,
        updatedAt: aegisAlerts.updatedAt,
      })
      .from(aegisAlerts)
      .where(and(
        eq(aegisAlerts.tenantId, context.tenant.id),
        eq(aegisAlerts.userId, context.user.id),
      ))
      .orderBy(desc(aegisAlerts.createdAt))
      .limit(pagination.limit + 1)
      .offset(pagination.offset)

    const hasMore = data.length > pagination.limit
    return NextResponse.json({
      data: hasMore ? data.slice(0, pagination.limit) : data,
      pagination: {
        limit: pagination.limit,
        offset: pagination.offset,
        nextOffset: hasMore ? pagination.offset + pagination.limit : null,
      },
      scope: { tenantId: context.tenant.id },
    })
  } catch {
    return NextResponse.json({ error: 'The alert service is temporarily unavailable.' }, { status: 503 })
  }
}
