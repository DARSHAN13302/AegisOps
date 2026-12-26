/**
 * pg-connection-string currently treats these legacy modes as aliases for
 * verify-full. Make that effective TLS behavior explicit before parsing so
 * future parser versions do not silently change the security semantics.
 *
 * Other modes, malformed URLs and ambiguous duplicate parameters are left
 * untouched; this helper never downgrades TLS or invents a mode.
 */
export function normalizePostgresSslMode(connectionString: string): string {
  try {
    const parsed = new URL(connectionString)
    const sslModes = parsed.searchParams.getAll('sslmode')

    if (sslModes.length !== 1) {
      return connectionString
    }

    const currentMode = sslModes[0].toLowerCase()
    const legacyAliases = new Set(['prefer', 'require', 'verify-ca'])

    if (!legacyAliases.has(currentMode)) {
      return connectionString
    }

    parsed.searchParams.set('sslmode', 'verify-full')
    return parsed.toString()
  } catch {
    // Leave URL validation to the PostgreSQL driver, which already owns
    // connection-string validation and error reporting.
    return connectionString
  }
}
