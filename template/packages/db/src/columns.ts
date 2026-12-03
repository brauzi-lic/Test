import { newId } from '@minda/schemas'
import type { Id } from '@minda/schemas'
import { integer, timestamp, uuid } from 'drizzle-orm/pg-core'

/**
 * Column conventions for every table. Column names come from the keys in snake_case
 * (the client sets `casing: 'snake_case'`).
 */

/** UUIDv7 primary key. The client may supply it (offline creates); otherwise generated. */
export const id = () => uuid().$type<Id>().primaryKey().$defaultFn(newId)

/** A foreign key to another table's `id`. */
export const reference = () => uuid().$type<Id>()

export const auditColumns = {
  createdAt: timestamp({ withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp({ withTimezone: true })
    .notNull()
    .defaultNow()
    .$onUpdate(() => new Date()),
  /** Optimistic concurrency: updates compare-and-swap on this. */
  version: integer().notNull().default(1),
  /** Soft delete, so deletes can be audited and synced. */
  deletedAt: timestamp({ withTimezone: true }),
}
