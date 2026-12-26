import 'server-only'
import { drizzle } from 'drizzle-orm/node-postgres'
import { Pool } from 'pg'
import * as schema from './schema'
import { normalizePostgresSslMode } from './connection-string'

let pool: Pool | undefined

function getConnectionString(): string {
  const connectionString = process.env.DATABASE_URL

  if (!connectionString) {
    throw new Error(
      'DATABASE_URL is required to perform database operations.'
    )
  }

  return normalizePostgresSslMode(connectionString)
}

export function getPool(): Pool {
  if (!pool) {
    pool = new Pool({
      connectionString: getConnectionString(),
      max: 5,
      idleTimeoutMillis: 30_000,
      connectionTimeoutMillis: 5_000,
    })
  }

  return pool
}

function createDatabase() {
  return drizzle(getPool(), { schema })
}

type Database = ReturnType<typeof createDatabase>

let database: Database | undefined

function getDatabase(): Database {
  if (!database) {
    database = createDatabase()
  }

  return database
}

export const db = new Proxy({} as Database, {
  get(_target, property) {
    const instance = getDatabase()
    const value = Reflect.get(instance, property, instance)

    return typeof value === 'function'
      ? value.bind(instance)
      : value
  },
})
