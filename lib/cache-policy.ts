export const MAX_CACHE_ENTRY_BYTES = 64 * 1024
export const MIN_CACHE_TTL_SECONDS = 1
export const MAX_CACHE_TTL_SECONDS = 60 * 60

const namespacePattern = /^[a-z][a-z0-9._-]{0,63}$/u
const keyPattern = /^[a-zA-Z0-9][a-zA-Z0-9:._/-]{0,159}$/u

export function isValidCacheNamespace(value: unknown): value is string {
  return typeof value === 'string' && namespacePattern.test(value)
}

export function isValidCacheKey(value: unknown): value is string {
  return typeof value === 'string' && keyPattern.test(value)
}

export function isValidCacheTtl(value: unknown): value is number {
  return typeof value === 'number'
    && Number.isInteger(value)
    && value >= MIN_CACHE_TTL_SECONDS
    && value <= MAX_CACHE_TTL_SECONDS
}

export function getCacheValueBytes(value: unknown): number | null {
  try {
    const serialized = JSON.stringify(value)
    if (typeof serialized !== 'string') return null
    return new TextEncoder().encode(serialized).byteLength
  } catch {
    return null
  }
}

export function isCacheValueWithinLimit(value: unknown): boolean {
  const size = getCacheValueBytes(value)
  return size !== null && size > 0 && size <= MAX_CACHE_ENTRY_BYTES
}
