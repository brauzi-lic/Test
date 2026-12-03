import { sql } from 'drizzle-orm'
import { drizzle } from 'drizzle-orm/node-postgres'
import pg from 'pg'
import * as schema from './schema/index.ts'

export interface CreateDbOptions {
  connectionString: string
  /**
   * Pool size per process. Keep it small on Lambda (1–2): every concurrent instance
   * opens its own pool, and RDS Proxy does the real pooling. ECS tasks can use more.
   */
  maxConnections?: number
  ssl?: boolean
}

export function createDb(options: CreateDbOptions) {
  const pool = new pg.Pool({
    connectionString: options.connectionString,
    max: options.maxConnections ?? 5,
    idleTimeoutMillis: 10_000,
    ssl: options.ssl ? { rejectUnauthorized: true } : undefined,
  })
  const db = drizzle(pool, { schema, casing: 'snake_case' })
  return { db, close: () => pool.end() }
}

export type Db = ReturnType<typeof createDb>['db']

/** Cheap round trip for health checks. */
export async function pingDb(db: Db): Promise<void> {
  await db.execute(sql`select 1`)
}
