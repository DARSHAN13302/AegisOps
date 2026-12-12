import { and, desc, eq, lte } from 'drizzle-orm'
import { NextResponse } from 'next/server'
import { randomUUID } from 'node:crypto'
import { db } from '@/lib/db'
import { aegisAuditRecords, aegisCacheEntries } from '@/lib/db/schema'
import { getTenantContext } from '@/lib/server/tenant-context'
import {
  isValidCacheKey,
  isValidCacheNamespace,
} from '@/lib/cache-policy'

export const dynamic = 'force-dynamic'

export async function GET() {
  try {
    const context = await getTenantContext()
    if (!context) {
      return NextResponse.json({ error: 'Authentication required.' }, { status: 401 })
    }

    const rows = await db
      .select({
        id: aegisCacheEntries.id,
        namespace: aegisCacheEntries.namespace,
        cacheKey: aegisCacheEntries.cacheKey,
        version: aegisCacheEntries.version,
        hitCount: aegisCacheEntries.hitCount,
        missCount: aegisCacheEntries.missCount,
        cacheBytes: aegisCacheEntries.cacheBytes,
        createdAt: aegisCacheEntries.createdAt,
        updatedAt: aegisCacheEntries.updatedAt,
        lastAccessedAt: aegisCacheEntries.lastAccessedAt,
        expiresAt: aegisCacheEntries.expiresAt,
      })
      .from(aegisCacheEntries)
      .where(and(
        eq(aegisCacheEntries.tenantId, context.tenant.id),
        eq(aegisCacheEntries.userId, context.user.id),
      ))
      .orderBy(desc(aegisCacheEntries.updatedAt))
      .limit(100)

    const now = Date.now()
    const active = rows.filter((row) => row.expiresAt.getTime() > now)
    const expired = rows.length - active.length
    const hits = active.reduce((total, row) => total + row.hitCount, 0)
    const misses = active.reduce((total, row) => total + row.missCount, 0)
    const requests = hits + misses

    return NextResponse.json({
      data: rows.map((row) => ({
        ...row,
        status: row.expiresAt.getTime() > now ? 'active' : 'expired',
      })),
      stats: {
        entriesShown: rows.length,
        activeEntries: active.length,
        expiredEntries: expired,
        hits,
        misses,
        hitRatePercent: requests === 0 ? 0 : Math.round((hits / requests) * 100),
        storedBytes: active.reduce((total, row) => total + row.cacheBytes, 0),
        sampleLimit: 100,
      },
    }, { headers: { 'Cache-Control': 'no-store' } })
  } catch {
    return NextResponse.json({ error: 'The cache ledger is temporarily unavailable.' }, { status: 503 })
  }
}

export async function POST(request: Request) {
  const context = await getTenantContext().catch(() => null)
  if (!context) {
    return NextResponse.json({ error: 'Authentication required.' }, { status: 401 })
  }
  if (!['owner', 'admin'].includes(context.tenant.role)) {
    return NextResponse.json({ error: 'Only workspace owners and admins can manage cache entries.' }, { status: 403 })
  }

  let body: unknown
  try {
    body = await request.json()
  } catch {
    return NextResponse.json({ error: 'Request body must be valid JSON.' }, { status: 400 })
  }

  if (!body || typeof body !== 'object' || Array.isArray(body)) {
    return NextResponse.json({ error: 'A cache action is required.' }, { status: 400 })
  }

  const action = (body as Record<string, unknown>).action
  const entryId = (body as Record<string, unknown>).entryId
  if (action !== 'invalidate' && action !== 'purge-expired') {
    return NextResponse.json({ error: 'Unsupported cache action.' }, { status: 400 })
  }
  if (action === 'invalidate' && (typeof entryId !== 'string' || entryId.length > 64)) {
    return NextResponse.json({ error: 'A valid cache entry ID is required.' }, { status: 400 })
  }

  try {
    const result = await db.transaction(async (tx) => {
      const scope = [
        eq(aegisCacheEntries.tenantId, context.tenant.id),
        eq(aegisCacheEntries.userId, context.user.id),
      ]
      const where = action === 'purge-expired'
        ? and(...scope, lte(aegisCacheEntries.expiresAt, new Date()))
        : and(...scope, eq(aegisCacheEntries.id, entryId as string))

      const removed = await tx
        .delete(aegisCacheEntries)
        .where(where)
        .returning({
          id: aegisCacheEntries.id,
          namespace: aegisCacheEntries.namespace,
        })

      await tx.insert(aegisAuditRecords).values({
        id: randomUUID(),
        tenantId: context.tenant.id,
        userId: context.user.id,
        actorId: context.user.id,
        correlationId: randomUUID(),
        action: action === 'purge-expired' ? 'cache.expired.purge' : 'cache.entry.invalidate',
        resourceType: 'cache_entry',
        resourceId: action === 'invalidate' ? (removed[0]?.id ?? null) : null,
        outcome: 'success',
        metadata: {
          affected_entries: removed.length,
          namespace: action === 'invalidate' ? (removed[0]?.namespace ?? null) : 'all-expired',
        },
      })

      return { removed: removed.length }
    })

    return NextResponse.json({ data: result }, {
      headers: { 'Cache-Control': 'no-store' },
    })
  } catch {
    return NextResponse.json({ error: 'The cache action could not be completed.' }, { status: 503 })
  }
}
