import { z } from 'zod'

/**
 * Deployment environments. `local` is a developer machine; the rest mirror LIC's
 * existing promotion path. Rename or extend here; every consumer reads this enum.
 */
export const AppEnvironment = z.enum(['local', 'dev', 'test', 'accp', 'prod'])
export type AppEnvironment = z.infer<typeof AppEnvironment>

export function isProduction(environment: AppEnvironment): boolean {
  return environment === 'prod'
}
