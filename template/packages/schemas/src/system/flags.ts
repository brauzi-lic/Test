import { z } from 'zod'

/** Evaluated feature-flag values as the API serves them to clients. */
export const FlagValues = z.record(z.string(), z.union([z.boolean(), z.string(), z.number()]))
export type FlagValues = z.infer<typeof FlagValues>
