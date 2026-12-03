import { randomUUID } from 'node:crypto'
import { contract, CONTRACT_VERSION } from '@minda/contract'
import type { Logger } from '@minda/logger'
import { OpenAPIGenerator } from '@orpc/openapi'
import { OpenAPIHandler } from '@orpc/openapi/fetch'
import { onError } from '@orpc/server'
import { RPCHandler } from '@orpc/server/fetch'
import { ZodToJsonSchemaConverter } from '@orpc/zod/zod4'
import { Hono } from 'hono'
import type { Context } from 'hono'
import { cors } from 'hono/cors'
import type { Container } from '../container.ts'
import type { ApiContext } from '../orpc/base.ts'
import { router } from '../orpc/router.ts'

type Env = { Variables: { requestId: string; logger: Logger } }

/**
 * The HTTP app. Runtime-agnostic: the same app runs on Lambda (entry/lambda.ts) and as a
 * long-lived server on ECS or locally (entry/node.ts).
 *
 *   /rpc/*     oRPC protocol, for MINDA's own TypeScript clients
 *   /api/*     REST + OpenAPI over the same procedures, e.g. GET /api/v1/system/health
 *   /health    liveness (process is up), for load balancers
 *   /ready     readiness (dependencies reachable)
 */
export function createApp(container: Container) {
  const { env, logger, services, verifyToken } = container
  const app = new Hono<Env>()

  const logUnexpected = onError((error) =>
    logger.error({ err: error }, 'unhandled procedure error'),
  )
  const rpc = new RPCHandler(router, { interceptors: [logUnexpected] })
  const rest = new OpenAPIHandler(router, { interceptors: [logUnexpected] })

  app.use('*', async (c, next) => {
    const requestId = c.req.header('x-request-id') ?? randomUUID()
    const requestLogger = logger.child({ requestId })
    c.set('requestId', requestId)
    c.set('logger', requestLogger)
    const started = performance.now()
    await next()
    c.header('x-request-id', requestId)
    c.header('x-contract-version', CONTRACT_VERSION)
    requestLogger.info(
      {
        method: c.req.method,
        path: c.req.path,
        status: c.res.status,
        durationMs: Math.round(performance.now() - started),
      },
      'request',
    )
  })

  app.use(
    '*',
    cors({
      origin: env.CORS_ORIGINS,
      allowHeaders: ['authorization', 'content-type', 'x-request-id'],
      exposeHeaders: ['x-request-id', 'x-contract-version'],
      maxAge: 600,
    }),
  )

  app.get('/health', (c) => c.json({ status: 'ok' }))

  app.get('/ready', async (c) => {
    const health = await services.system.health({
      requestId: c.get('requestId'),
      logger: c.get('logger'),
    })
    return c.json(health, health.status === 'down' ? 503 : 200)
  })

  if (env.EXPOSE_OPENAPI) {
    const generator = new OpenAPIGenerator({ schemaConverters: [new ZodToJsonSchemaConverter()] })
    app.get('/api/:version/openapi.json', async (c) => {
      const version = c.req.param('version')
      if (!(version in contract)) return c.json({ code: 'NOT_FOUND' }, 404)
      const spec = await generator.generate(contract[version as keyof typeof contract], {
        info: { title: `MINDA API ${version}`, version: CONTRACT_VERSION },
        servers: [{ url: '/api' }],
      })
      return c.json(spec)
    })
  }

  const apiContext = (c: Context<Env>): ApiContext => ({
    requestId: c.get('requestId'),
    logger: c.get('logger'),
    services,
    authorization: c.req.header('authorization'),
    verifyToken,
  })

  app.use('/rpc/*', async (c, next) => {
    const { matched, response } = await rpc.handle(c.req.raw, {
      prefix: '/rpc',
      context: apiContext(c),
    })
    if (matched) return c.newResponse(response.body, response)
    await next()
  })

  app.use('/api/*', async (c, next) => {
    const { matched, response } = await rest.handle(c.req.raw, {
      prefix: '/api',
      context: apiContext(c),
    })
    if (matched) return c.newResponse(response.body, response)
    await next()
  })

  app.notFound((c) => c.json({ code: 'NOT_FOUND', message: 'Not found' }, 404))

  return app
}
