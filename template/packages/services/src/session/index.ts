import type { Principal } from '@minda/schemas'
import type { RequestContext } from '../context.ts'

export function createSessionService() {
  return {
    /** The verified caller. Only reachable through routes that require a principal. */
    me(ctx: RequestContext): Principal {
      if (!ctx.principal) throw new Error('session.me called without a principal')
      return ctx.principal
    },
  }
}

export type SessionService = ReturnType<typeof createSessionService>
