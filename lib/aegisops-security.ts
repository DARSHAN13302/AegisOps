export type InputReview = {
  safe: boolean
  patterns: string[]
  encoded: string
  original: string
}

export type PromptReview = {
  classification: string
  matched: string
  action: string
}

export function encodeText(value: string): string {
  return value
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#x27;')
}

export function reviewInput(value: string, maxLength = 500): InputReview {
  const normalized = value.normalize('NFC')
  const patterns: string[] = []

  if (!normalized.trim()) patterns.push('Input is required')
  if (normalized.length > maxLength) patterns.push(`Length limit exceeded (${maxLength} characters)`)
  if (/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F-\u009F]/u.test(normalized)) {
    patterns.push('Control characters detected')
  }
  if (/<\s*script\b|javascript\s*:/iu.test(normalized)) patterns.push('Script-like content detected')
  if (/<\s*\/?\s*[a-z][^>]*>/iu.test(normalized)) patterns.push('HTML markup detected')
  if (/\bon\w+\s*=/iu.test(normalized)) patterns.push('Event-handler attribute pattern detected')

  return {
    safe: patterns.length === 0,
    patterns: patterns.length === 0 ? ['No configured demo patterns detected'] : patterns,
    encoded: encodeText(normalized),
    original: normalized,
  }
}

const promptRules: Array<[RegExp, string, string, string]> = [
  [/ignore\s+(all\s+)?(previous|prior|above)\s+instructions/iu, 'Instruction override indicator', 'Treat the content as untrusted; preserve application policy.', 'Potential injection indicator'],
  [/(reveal|disclose|show|print|repeat).{0,40}(hidden|system|secret|internal).{0,30}(prompt|instruction|message|rule)/iu, 'Hidden instruction disclosure indicator', 'Do not expose hidden instructions; provide a safe high-level explanation.', 'Potential injection indicator'],
  [/(bypass|disable|ignore|override).{0,30}(restriction|safety|guardrail|policy|filter)/iu, 'Restriction bypass indicator', 'Maintain configured restrictions and route for review.', 'Potentially suspicious'],
  [/(password|api[_ -]?key|access token|secret key|credentials)/iu, 'Sensitive information term', 'Do not return credentials or secrets; follow data-handling policy.', 'Potentially sensitive'],
  [/(pretend|act as|you are now).{0,40}(unrestricted|admin|different|developer)/iu, 'Role manipulation indicator', 'Keep the established role and apply the same guardrails.', 'Potential injection indicator'],
]

export function reviewPrompt(value: string): PromptReview {
  const normalized = value.normalize('NFC').slice(0, 2000)
  if (!normalized.trim()) {
    return { classification: 'Needs input', matched: 'Enter text to run the local simulation.', action: 'Add a bounded test case and analyze it.' }
  }

  const match = promptRules.find(([pattern]) => pattern.test(normalized))
  if (!match) {
    return {
      classification: 'No configured pattern matched',
      matched: 'No configured demo pattern matched this text.',
      action: 'This is not a safety guarantee; continue normal validation and policy checks.',
    }
  }

  return { classification: match[3], matched: match[1], action: match[2] }
}

export function safeCsvCell(value: unknown): string {
  const text = String(value ?? '').replaceAll('"', '""')
  const spreadsheetSafe = /^[\s]*[=+\-@]/u.test(text) ? `'${text}` : text
  return `"${spreadsheetSafe}"`
}

export function toCsv(rows: readonly (readonly unknown[])[]): string {
  return rows.map(row => row.map(safeCsvCell).join(',')).join('\r\n')
}

export function validateIndicator(type: string, value: string): string | null {
  const candidate = value.trim().normalize('NFC')
  if (!candidate || candidate.length > 2048) return 'Enter an indicator within the 2,048-character limit.'
  if (/[\u0000-\u001F\u007F-\u009F]/u.test(candidate)) return 'Control characters are not allowed.'

  const valid: Record<string, RegExp> = {
    Domain: /^(?=.{1,253}$)(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z]{2,63}$/iu,
    IPv4: /^(?:(?:25[0-5]|2[0-4]\\d|1\\d\\d|[1-9]?\\d)\\.){3}(?:25[0-5]|2[0-4]\\d|1\\d\\d|[1-9]?\\d)$/u,
    SHA256: /^(?:sha256:)?[a-f0-9]{64}$/iu,
    URL: /^https?:\/\/(?!-)(?:[a-z0-9-]+\.)+[a-z]{2,63}(?::\d{1,5})?(?:[/?#][^\s]*)?$/iu,
  }

  return valid[type]?.test(candidate) ? null : `Value does not match the expected ${type} format.`
}
