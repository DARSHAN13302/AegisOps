import assert from 'node:assert/strict'
import test from 'node:test'
import {
  hasExplicitTimezone,
  isOneOf,
  readBoundedText,
  redactSensitiveText,
  sanitizeEventMetadata,
} from './aegisops-records.ts'

test('bounded text trims input and rejects empty, non-string, and overlong values', () => {
  assert.equal(readBoundedText('  workstation-01  ', 40), 'workstation-01')
  assert.equal(readBoundedText('   ', 40), null)
  assert.equal(readBoundedText(17, 40), null)
  assert.equal(readBoundedText('x'.repeat(41), 40), null)
})

test('enum checks accept only an explicit allowlist', () => {
  assert.equal(isOneOf('high', ['low', 'medium', 'high'] as const), true)
  assert.equal(isOneOf('root', ['low', 'medium', 'high'] as const), false)
})

test('timestamps must include an explicit timezone', () => {
  assert.equal(hasExplicitTimezone('2026-12-11T18:00:00Z'), true)
  assert.equal(hasExplicitTimezone('2026-12-11T23:30:00+05:30'), true)
  assert.equal(hasExplicitTimezone('2026-12-11T18:00:00'), false)
})

test('sensitive text is redacted before it can be persisted', () => {
  const source = 'Contact analyst@example.com using Bearer abc123 and sk_live_0123456789abcdefghijkl'
  const redacted = redactSensitiveText(source)
  assert.doesNotMatch(redacted, /analyst@example\.com|Bearer abc123|sk_live_0123456789abcdefghijkl/u)
  assert.match(redacted, /REDACTED_EMAIL|REDACTED_KEY/u)
})

test('event metadata is allowlisted and strips sensitive keys', () => {
  const result = sanitizeEventMetadata({
    route: '/api/login',
    status_code: 401,
    password: 'do-not-store',
    token: 'secret',
    unapproved: 'discard',
    source_system: 'edge-gateway',
  })
  assert.deepEqual(result, {
    route: '/api/login',
    status_code: 401,
    source_system: 'edge-gateway',
  })
})
