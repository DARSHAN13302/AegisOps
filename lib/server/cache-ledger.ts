import 'server-only'

import { randomUUID } from 'node:crypto'
import { and, eq, gt, sql } from 'drizzle-orm'
import { db } from '@/lib/db'
import { aegisCacheEntries } from '@/lib/db/schema'
import {
  isCacheValueWithinLimit,
  isValidCacheKey,
  isValidCacheNamespace,
  isValidCacheTtl,
  getCacheValueBytes,
} from '@/lib/cache-policy'

type CacheScope = {
  tenantId: string
  userId: string
  namespace: string
  cacheKey: string
}

type CacheWrite = CacheScope & {
  value: unknown
  ttlSeconds: number
  version?: number
}

export async function readCacheValue<T>(
  scope: CacheScope,
): Promise<{ hit: true; value: T } | { hit: false }> {
  const now = new Date()
  const [entry] = await db
    .select({
      id: aegisCacheEntries.id,
      value: aegisCacheEntries.cacheValue,
    })
    .from(aegisCacheEntries)
    .where(and(
      eq(aegisCacheEntries.tenantId, scope.tenantId),
      eq(aegisCacheEntries.userId, scope.userId),
      eq(aegisCacheEntries.namespace, scope.namespace),
      eq(aegisCacheEntries.cacheKey, scope.cacheKey),
      gt(aegisCacheEntries.expiresAt, now),
    ))
    .limit(1)

  if (!entry) return { hit: false }

  await db
    .update(aegisCacheEntries)
    .set({
      hitCount: sql.raw('"hit_count" + 1'),
      lastAccessedAt: now,
    })
    .where(eq(aegisCacheEntries.id, entry.id))

  return { hit: true, value: entry.value as T }
}

export async function writeCacheValue(input: CacheWrite): Promise<void> {
  if (
    !isValidCacheNamespace(input.namespace) ||
    !isValidCacheKey(input.cacheKey) ||
    !isValidCacheTtl(input.ttlSeconds) ||
    !isCacheValueWithinLimit(input.value)
  ) {
    throw new Error('INVALID_CACHE_ENTRY')
  }

  const now = new Date()
  const expiresAt = new Date(now.getTime() + input.ttlSeconds * 1000)
  const cacheBytes = getCacheValueBytes(input.value)

  if (cacheBytes === null) throw new Error('INVALID_CACHE_ENTRY')

  await db
    .insert(aegisCacheEntries)
    .values({
      id: randomUUID(),
      tenantId: input.tenantId,
      userId: input.userId,
      namespace: input.namespace,
      cacheKey: input.cacheKey,
      cacheValue: input.value,
      version: input.version ?? 1,
      hitCount: 0,
      missCount: 1,
      cacheBytes,
      createdAt: now,
      updatedAt: now,
      lastAccessedAt: now,
      expiresAt,
    })
    .onConflictDoUpdate({
      target: [
        aegisCacheEntries.tenantId,
        aegisCacheEntries.userId,
        aegisCacheEntries.namespace,
        aegisCacheEntries.cacheKey,
      ],
      set: {
        cacheValue: input.value,
        version: input.version ?? 1,
        missCount: sql.raw('"aegis_cache_entries"."miss_count" + 1'),
        cacheBytes,
        updatedAt: now,
        lastAccessedAt: now,
        expiresAt,
      },
    })
}

export async function getOrSetCacheValue<T>(input: Omit<CacheWrite, 'value'> & {
  load: () => Promise<T>
}): Promise<{ value: T; cache: 'hit' | 'miss' }> {
  const cached = await readCacheValue<T>(input)
  if (cached.hit) return { value: cached.value, cache: 'hit' }

  const value = await input.load()
  await writeCacheValue({ ...input, value })
  return { value, cache: 'miss' }
}
