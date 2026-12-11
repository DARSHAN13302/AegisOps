export type SafeMetadataValue = string | number | boolean | null
export type SafeMetadata = Record<string, SafeMetadataValue>

const sensitiveTextPatterns = [
  { pattern: /\bBearer\s+[^\s,;]+/giu, replacement: 'Bearer [REDACTED]' },
  { pattern: /\b[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}\b/giu, replacement: '[REDACTED_EMAIL]' },
  { pattern: /\b(?:sk|pk|api)[-_][A-Za-z0-9_-]{16,}\b/giu, replacement: '[REDACTED_KEY]' },
  { pattern: /\beyJ[A-Za-z0-9_-]{10,}\.[A-Za-z0-9_-]{10,}\.[A-Za-z0-9_-]{10,}\b/gu, replacement: '[REDACTED_TOKEN]' },
] as const

const allowedMetadataKeys = new Set([
  'method',
  'route',
  'rule_id',
  'rule_version',
  'status_code',
  'source_system',
  'actor_type',
  'event_type',
])

export function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

export function readBoundedText(value: unknown, maxLength: number): string | null {
  if (typeof value !== 'string') return null
  const normalized = value.trim()
  if (!normalized || normalized.length > maxLength) return null
  return normalized
}

export function isOneOf<const T extends readonly string[]>(
  value: unknown,
  allowed: T,
): value is T[number] {
  return typeof value === 'string' && (allowed as readonly string[]).includes(value)
}

export function hasExplicitTimezone(value: string): boolean {
  return /(?:Z|[+-](?:0\d|1\d|2[0-3]):[0-5]\d)$/iu.test(value)
}

export function redactSensitiveText(value: string): string {
  let redacted = value
  for (const item of sensitiveTextPatterns) {
    redacted = redacted.replace(item.pattern, item.replacement)
  }
  return redacted.slice(0, 2000)
}

export function sanitizeEventMetadata(value: unknown): SafeMetadata {
  if (!isRecord(value)) return {}

  const output: SafeMetadata = {}
  for (const [key, rawValue] of Object.entries(value)) {
    const normalizedKey = key.trim().toLowerCase()
    if (!allowedMetadataKeys.has(normalizedKey)) continue

    if (typeof rawValue === 'string') {
      output[normalizedKey] = redactSensitiveText(rawValue.slice(0, 500))
    } else if (
      rawValue === null
      || typeof rawValue === 'boolean'
      || (typeof rawValue === 'number' && Number.isFinite(rawValue))
    ) {
      output[normalizedKey] = rawValue
    }
  }
  return output
}
