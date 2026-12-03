import { createFlagService, flags, staticFlagProvider } from '@minda/flags'
import { createLogger } from '@minda/logger'
import type { Principal } from '@minda/schemas'
import { createServices } from '@minda/services'
import type { ServiceDeps } from '@minda/services'
import { createRouterClient } from '@orpc/server'
import { Writable } from 'node:stream'
import { describe, expect, it } from 'vitest'
import type { TokenVerifier } from '../auth/auth0.ts'
import type { ApiContext } from './base.ts'
import { router } from './router.ts'

const logger = createLogger({
  service: 'test',
  environment: 'test',
  version: '0',
  destination: new Writable({ write: (_chunk, _encoding, done) => done() }),
})

// Only what the routes under test touch.
const services = createServices({
  db: { execute: () => Promise.resolve() },
  fdp: { health: () => Promise.resolve({ status: 'ok' }) },
  storage: { ping: () => Promise.resolve() },
  flags: createFlagService({ registry: flags, provider: staticFlagProvider() }),
  jobs: { enqueue: () => Promise.resolve({ id: 'job' }) },
  logger,
  runtime: { environment: 'test', version: '1.0.0' },
} as unknown as ServiceDeps)

const user: Principal = { kind: 'user', subject: 'auth0|abc', scopes: [] }
const verifyToken: TokenVerifier = (token) =>
  token === 'good' ? Promise.resolve(user) : Promise.reject(new Error('bad token'))

function client(context: Partial<ApiContext> = {}) {
  return createRouterClient(router, {
    context: {
      requestId: 'req-1',
      logger,
      services,
      authorization: undefined,
      verifyToken,
      ...context,
    },
  })
}

describe('router', () => {
  it('serves public routes without a token', async () => {
    const health = await client().v1.system.health()
    expect(health.status).toBe('ok')
  })

  it('rejects protected routes without a token', async () => {
    await expect(client().v1.session.me()).rejects.toMatchObject({ code: 'UNAUTHORIZED' })
  })

  it('rejects an invalid token', async () => {
    await expect(client({ authorization: 'Bearer nope' }).v1.session.me()).rejects.toMatchObject({
      code: 'UNAUTHORIZED',
    })
  })

  it('returns the verified principal', async () => {
    await expect(client({ authorization: 'Bearer good' }).v1.session.me()).resolves.toEqual(user)
  })

  it('answers 401, not a crash, when Auth0 is not configured', async () => {
    await expect(
      client({ authorization: 'Bearer good', verifyToken: undefined }).v1.session.me(),
    ).rejects.toMatchObject({ code: 'UNAUTHORIZED' })
  })
})
