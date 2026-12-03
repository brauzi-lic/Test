import type { AccessLevel } from '@minda/schemas'
import { oc } from '@orpc/contract'

export interface RouteMeta {
  /**
   * Who may call the route. Every route starts as `user` (signed in), so it is only
   * public or service-only if it says so. The API enforces this in one middleware.
   */
  access?: AccessLevel
  /** Scopes the caller must hold, all of them. */
  scopes?: readonly string[]
  /**
   * `internal`: MINDA's own apps only. `partner`: included in the published spec that
   * other teams generate clients from (C#, Python, ...).
   */
  visibility?: 'internal' | 'partner'
}

/** Every route is built from this, so all of them share the defaults and error types. */
export const base = oc.$meta<RouteMeta>({ access: 'user', visibility: 'internal' }).errors({
  UNAUTHORIZED: { status: 401, message: 'Sign in to continue.' },
  FORBIDDEN: { status: 403, message: 'You do not have access to this.' },
})
