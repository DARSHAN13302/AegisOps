import assert from 'node:assert/strict'
import test from 'node:test'
import {
  getCacheValueBytes,
  isCacheValueWithinLimit,
  isValidCacheKey,
  isValidCacheNamespace,
  isValidCacheTtl,
} from './cache-policy.ts'

test('accepts bounded namespaces and cache keys', () => {
  assert.equal(isValidCacheNamespace('dashboard.summary'), true)
  assert.equal(isValidCacheKey('summary:v1'), true)
  assert.equal(isValidCacheNamespace('Dashboard'), false)
  assert.equal(isValidCacheKey('../secret'), false)
  assert.equal(isValidCacheKey(''), false)
})

test('TTL is an integer between one second and one hour', () => {
  assert.equal(isValidCacheTtl(30), true)
  assert.equal(isValidCacheTtl(1), true)
  assert.equal(isValidCacheTtl(3600), true)
  assert.equal(isValidCacheTtl(0), false)
  assert.equal(isValidCacheTtl(3601), false)
  assert.equal(isValidCacheTtl(1.5), false)
})

test('cache values are measured as UTF-8 JSON and bounded to 64 KiB', () => {
  assert.equal(getCacheValueBytes({ ok: true }) !== null, true)
  assert.equal(isCacheValueWithinLimit({ count: 5 }), true)
  assert.equal(isCacheValueWithinLimit('x'.repeat(70 * 1024)), false)
  assert.equal(isCacheValueWithinLimit(undefined), false)
  const circular: Record<string, unknown> = {}
  circular.self = circular
  assert.equal(isCacheValueWithinLimit(circular), false)
})
