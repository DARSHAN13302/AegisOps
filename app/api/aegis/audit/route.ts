import { and, desc, eq } from 'drizzle-orm'
import { NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { aegisAuditRecords } from '@/lib/db/schema'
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

    const records = await db
      .select({
        id: aegisAuditRecords.id,
        actorId: aegisAuditRecords.actorId,
        correlationId: aegisAuditRecords.correlationId,
        action: aegisAuditRecords.action,
        resourceType: aegisAuditRecords.resourceType,
        resourceId: aegisAuditRecords.resourceId,
        outcome: aegisAuditRecords.outcome,
        metadata: aegisAuditRecords.metadata,
        createdAt: aegisAuditRecords.createdAt,
      })
      .from(aegisAuditRecords)
      .where(and(
        eq(aegisAuditRecords.tenantId, context.tenant.id),
        eq(aegisAuditRecords.userId, context.user.id),
      ))
      .orderBy(desc(aegisAuditRecords.createdAt))
      .limit(pagination.limit + 1)
      .offset(pagination.offset)

    const hasMore = records.length > pagination.limit
    return NextResponse.json({
      data: hasMore ? records.slice(0, pagination.limit) : records,
      pagination: {
        limit: pagination.limit,
        offset: pagination.offset,
        nextOffset: hasMore ? pagination.offset + pagination.limit : null,
      },
      scope: { tenantId: context.tenant.id },
    })
  } catch {
    return NextResponse.json({ error: 'The audit service is temporarily unavailable.' }, { status: 503 })
  }
}
