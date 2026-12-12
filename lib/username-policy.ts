export const MIN_USERNAME_LENGTH = 3
export const MAX_USERNAME_LENGTH = 30

const usernamePattern = /^[a-z0-9_.]+$/u

const reservedUsernames = new Set([
  'admin',
  'administrator',
  'aegis',
  'aegisops',
  'api',
  'auth',
  'billing',
  'help',
  'moderator',
  'null',
  'root',
  'security',
  'support',
  'system',
  'webmaster',
])

export function normalizeUsername(value: string): string {
  return value.trim().toLowerCase()
}

export function getUsernameValidationError(value: string): string | null {
  const normalized = normalizeUsername(value)

  if (normalized.length < MIN_USERNAME_LENGTH) {
    return 'Username must contain at least ' + MIN_USERNAME_LENGTH + ' characters.'
  }

  if (normalized.length > MAX_USERNAME_LENGTH) {
    return 'Username must contain no more than ' + MAX_USERNAME_LENGTH + ' characters.'
  }

  if (!usernamePattern.test(normalized)) {
    return 'Use only letters, numbers, underscores, and periods.'
  }

  if (
    normalized.startsWith('.') ||
    normalized.endsWith('.') ||
    normalized.includes('..')
  ) {
    return 'Periods cannot be first, last, or repeated.'
  }

  if (reservedUsernames.has(normalized)) {
    return 'This username is reserved. Please choose another.'
  }

  return null
}

export function isUsernameValid(value: string): boolean {
  return getUsernameValidationError(value) === null
}
