import { isContractProcedure } from '@orpc/contract'
import type { AnyContractProcedure } from '@orpc/contract'

export interface ContractRoute {
  /** Dotted key path, e.g. `v1.system.health`. */
  key: string
  procedure: AnyContractProcedure
}

/** Lists every procedure in a contract router, depth first. */
export function listRoutes(router: unknown, path: string[] = []): ContractRoute[] {
  if (isContractProcedure(router)) {
    return [{ key: path.join('.'), procedure: router }]
  }
  if (typeof router !== 'object' || router === null) return []
  return Object.entries(router).flatMap(([key, child]) => listRoutes(child, [...path, key]))
}
