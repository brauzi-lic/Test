import { checkAccess } from '@minda/access'
import { contract } from '@minda/contract'
import type { RouteMeta } from '@minda/contract'
import type { Logger } from '@minda/logger'
import type { Principal } from '@minda/schemas'
import type { RequestContext, Services } from '@minda/services'
import { implement, ORPCError } from '@orpc/server'
import type { TokenVerifier } from '../auth/auth0.ts'

/** What the HTTP layer gives every call. */
export interface ApiContext {
  requestId: string
  logger: Logger
  services: Services
  /** Raw `Authorization` header, verified lazily by the access guard. */
  authorization: string | undefined
  verifyToken: TokenVerifier | undefined
}

const implementer = implement(contract).$context<ApiContext>()

/** One log line per procedure call, with its outcome and duration. */
const logCall = implementer.middleware(async ({ context, path, next }) => {
  const started = performance.now()
  const procedure = path.join('.')
  try {
    const result = await next()
    context.logger.info(
      { procedure, durationMs: Math.round(performance.now() - started) },
      'call ok',
    )
    return result
  } catch (error) {
    const code = error instanceof ORPCError ? error.code : 'INTERNAL_SERVER_ERROR'
    const log = code === 'INTERNAL_SERVER_ERROR' ? 'error' : 'info'
    context.logger[log](
      { procedure, code, err: error, durationMs: Math.round(performance.now() - started) },
      'call failed',
    )
    throw error
  }
})

async function resolvePrincipal(context: ApiContext): Promise<Principal | undefined> {
  const header = context.authorization
  if (!header?.startsWith('Bearer ')) return undefined
  if (!context.verifyToken) {
    throw new ORPCError('UNAUTHORIZED', {
      message: 'Sign-in is not configured for this environment.',
    })
  }
  try {
    return await context.verifyToken(header.slice('Bearer '.length))
  } catch {
    throw new ORPCError('UNAUTHORIZED', { message: 'Your session is invalid or has expired.' })
  }
}

/**
 * Default-deny access control for every route, driven by the contract's `meta.access`
 * (which defaults to `user`). A route is public only if its contract says so, and the
 * contract test pins every route's level, so loosening one is visible in review.
 */
const guard = implementer.middleware(async ({ context, procedure, next }) => {
  const meta = procedure['~orpc'].meta as RouteMeta
  const principal = await resolvePrincipal(context)
  const decision = checkAccess(principal, { level: meta.access ?? 'user', scopes: meta.scopes })
  if (!decision.allowed) {
    throw new ORPCError(decision.reason === 'unauthenticated' ? 'UNAUTHORIZED' : 'FORBIDDEN')
  }
  return next({ context: { principal } })
})

/** Build every route handler from this. */
export const os = implementer.use(logCall).use(guard)

/** The per-request context services receive. */
export function requestContext(context: ApiContext & { principal?: Principal }): RequestContext {
  return { requestId: context.requestId, logger: context.logger, principal: context.principal }
}
