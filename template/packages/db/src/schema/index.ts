// Tables, one folder per domain (schema/<domain>/*.ts), re-exported here so
// drizzle-kit and the client see them all. Example:
//
//   // schema/land-and-feed/paddocks.ts
//   import { pgTable, text } from 'drizzle-orm/pg-core'
//   import { auditColumns, id } from '../../columns.ts'
//   export const paddocks = pgTable('paddocks', { id: id(), name: text().notNull(), ...auditColumns })
//
//   // here
//   export * from './land-and-feed/paddocks.ts'
//
// Then: pnpm db:generate (writes SQL to drizzle/), review it, commit it.
export {}
