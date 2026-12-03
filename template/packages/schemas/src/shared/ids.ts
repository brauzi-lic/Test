import { v7 as uuidv7 } from 'uuid'
import { z } from 'zod'

/**
 * Entity id: a UUIDv7. Time-ordered, so inserts stay index-friendly, and safe to
 * generate on a client (records created offline keep their id).
 */
export const Id = z.uuidv7().brand<'Id'>()
export type Id = z.infer<typeof Id>

export function newId(): Id {
  return uuidv7() as Id
}
