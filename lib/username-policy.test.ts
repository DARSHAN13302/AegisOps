import assert from 'node:assert/strict'
import test from 'node:test'
import {
  getUsernameValidationError,
  isUsernameValid,
  normalizeUsername,
} from './username-policy.ts'

test('normalizes usernames by trimming whitespace and folding case', () => {
  assert.equal(normalizeUsername('  Aegis.Analyst  '), 'aegis.analyst')
})

test('accepts valid usernames using the supported character set', () => {
  assert.equal(isUsernameValid('darshan_01'), true)
  assert.equal(isUsernameValid('SOC.Analyst7'), true)
  assert.equal(isUsernameValid('blue-team'), false)
})

test('rejects usernames outside the configured length bounds', () => {
  assert.match(getUsernameValidationError('ab') ?? '', /at least 3/u)
  assert.match(getUsernameValidationError('a'.repeat(31)) ?? '', /no more than 30/u)
})

test('rejects unsupported characters and ambiguous period placement', () => {
  assert.equal(isUsernameValid('user@example'), false)
  assert.equal(isUsernameValid('.analyst'), false)
  assert.equal(isUsernameValid('analyst.'), false)
  assert.equal(isUsernameValid('analyst..one'), false)
})

test('reserves platform and privileged names case-insensitively', () => {
  assert.equal(isUsernameValid('ADMIN'), false)
  assert.equal(isUsernameValid('AegisOps'), false)
  assert.equal(isUsernameValid('root'), false)
})
