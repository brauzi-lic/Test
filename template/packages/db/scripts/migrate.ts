// Applies the committed migrations in drizzle/. Deployments run this as a pipeline step
// before the new code ships, never on application start (Lambda cold starts would race).
import { fileURLToPath } from 'node:url'
import { migrate } from 'drizzle-orm/node-postgres/migrator'
import { createDb } from '../src/client.ts'

const connectionString = process.env.DATABASE_URL
if (!connectionString) {
  console.error('DATABASE_URL is not set (see .env.example).')
  process.exit(1)
}

const { db, close } = createDb({ connectionString, maxConnections: 1 })
try {
  await migrate(db, { migrationsFolder: fileURLToPath(new URL('../drizzle', import.meta.url)) })
  console.log('migrations applied')
} finally {
  await close()
}
