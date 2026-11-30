import { and, desc, eq } from 'drizzle-orm'
import { NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { aegisAssets } from '@/lib/db/schema'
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
        id: aegisAssets.id,
        name: aegisAssets.name,
        assetType: aegisAssets.assetType,
        hostname: aegisAssets.hostname,
        address: aegisAssets.address,
        status: aegisAssets.status,
        criticality: aegisAssets.criticality,
        createdAt: aegisAssets.createdAt,
        updatedAt: aegisAssets.updatedAt,
      })
      .from(aegisAssets)
      .where(and(
        eq(aegisAssets.tenantId, context.tenant.id),
        eq(aegisAssets.userId, context.user.id),
      ))
      .orderBy(desc(aegisAssets.createdAt))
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
    return NextResponse.json({ error: 'The asset service is temporarily unavailable.' }, { status: 503 })
  }
}
