import type { ServiceDeps } from './context.ts'
import { createSessionService } from './session/index.ts'
import { createSystemService } from './system/index.ts'

export type { RequestContext, ServiceDeps } from './context.ts'

/** All services for one process. Add a domain by adding its factory here. */
export function createServices(deps: ServiceDeps) {
  return {
    session: createSessionService(),
    system: createSystemService(deps),
  }
}

export type Services = ReturnType<typeof createServices>
