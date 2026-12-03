import type { Db } from '@minda/db'
import type { FdpClient } from '@minda/fdp'
import { createFlagService, flags, staticFlagProvider } from '@minda/flags'
import { createLogger } from '@minda/logger'
import type { ObjectStorage } from '@minda/storage'
import { Writable } from 'node:stream'
import { describe, expect, it } from 'vitest'
import { createSystemService } from './index.ts'

const logger = createLogger({
  service: 'test',
  environment: 'test',
  version: '0',
  destination: new Writable({ write: (_chunk, _encoding, done) => done() }),
})
const ctx = { requestId: 'req-1', logger }

// Fakes: only the methods the service calls.
const db = { execute: () => Promise.resolve() } as unknown as Db
const storage = { ping: () => Promise.resolve() } as unknown as ObjectStorage
const fdpUp = { health: () => Promise.resolve({ status: 'ok' }) } as unknown as FdpClient
const fdpDown = { health: () => Promise.reject(new Error('unreachable')) } as unknown as FdpClient

function service(fdp: FdpClient) {
  return createSystemService({
    db,
    fdp,
    storage,
    flags: createFlagService({ registry: flags, provider: staticFlagProvider() }),
    runtime: { environment: 'test', version: '1.0.0' },
  })
}

describe('system.health', () => {
  it('is ok when every dependency answers', async () => {
    const health = await service(fdpUp).health(ctx)
    expect(health.status).toBe('ok')
    expect(health.dependencies.map((d) => d.name)).toEqual(['database', 'fdp', 'storage'])
  })

  it('degrades, not fails, when the FDP is down', async () => {
    const health = await service(fdpDown).health(ctx)
    expect(health.status).toBe('degraded')
    expect(health.dependencies.find((d) => d.name === 'fdp')).toMatchObject({
      status: 'down',
      detail: 'unreachable',
    })
  })
})
