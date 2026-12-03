import { FlagValues, HealthStatus } from '@minda/schemas'
import { base } from '../base.ts'

export const system = {
  health: base
    .meta({ access: 'public' })
    .route({ method: 'GET', path: '/system/health', tags: ['system'], summary: 'Service health' })
    .output(HealthStatus),

  flags: base
    .meta({ access: 'public' })
    .route({ method: 'GET', path: '/system/flags', tags: ['system'], summary: 'Feature flags' })
    .output(FlagValues),
}
