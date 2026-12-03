import { z } from 'zod'
import { Instant } from '../shared/dates.ts'
import { AppEnvironment } from '../shared/environment.ts'

export const DependencyCheck = z.object({
  name: z.string(),
  status: z.enum(['ok', 'down']),
  latencyMs: z.number().nonnegative(),
  detail: z.string().optional(),
})
export type DependencyCheck = z.infer<typeof DependencyCheck>

export const OverallStatus = z.enum(['ok', 'degraded', 'down'])
export type OverallStatus = z.infer<typeof OverallStatus>

export const HealthStatus = z.object({
  status: OverallStatus,
  environment: AppEnvironment,
  version: z.string(),
  checkedAt: Instant,
  dependencies: z.array(DependencyCheck),
})
export type HealthStatus = z.infer<typeof HealthStatus>
