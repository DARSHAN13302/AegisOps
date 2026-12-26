import assert from 'node:assert/strict'
import test from 'node:test'

import { normalizePostgresSslMode } from './connection-string.ts'

test('normalizes the parser legacy SSL aliases to verify-full', () => {
  for (const mode of ['prefer', 'require', 'verify-ca']) {
    const source = `postgresql://db.example/app?sslmode=${mode}`
    const parsed = new URL(normalizePostgresSslMode(source))

    assert.equal(parsed.searchParams.get('sslmode'), 'verify-full')
  }
})

test('preserves explicit TLS modes and connection strings without sslmode', () => {
  for (const source of [
    'postgresql://db.example/app?sslmode=verify-full',
    'postgresql://db.example/app?sslmode=disable',
    'postgresql://db.example/app?application_name=aegisops',
  ]) {
    assert.equal(normalizePostgresSslMode(source), source)
  }
})

test('preserves credentials and unrelated connection parameters', () => {
  const source =
    'postgresql://app:p%40ss%3Aword@db.example:5432/aegis?sslmode=require&application_name=aegisops'
  const normalized = new URL(normalizePostgresSslMode(source))

  assert.equal(normalized.username, 'app')
  assert.equal(decodeURIComponent(normalized.password), 'p@ss:word')
  assert.equal(normalized.pathname, '/aegis')
  assert.equal(normalized.searchParams.get('sslmode'), 'verify-full')
  assert.equal(normalized.searchParams.get('application_name'), 'aegisops')
})

test('does not guess when sslmode is duplicated or URL is malformed', () => {
  const duplicate =
    'postgresql://db.example/app?sslmode=require&sslmode=verify-ca'
  const malformed = 'not-a-postgres-url?sslmode=require'

  assert.equal(normalizePostgresSslMode(duplicate), duplicate)
  assert.equal(normalizePostgresSslMode(malformed), malformed)
})
