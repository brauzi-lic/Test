import { createLogger } from '@minda/logger'
import { Writable } from 'node:stream'
import { describe, expect, it, vi } from 'vitest'
import { z } from 'zod'
import { createInlineQueue } from './inline.ts'
import { defineJob } from './index.ts'

const silent = createLogger({
  service: 'test',
  environment: 'test',
  version: '0',
  destination: new Writable({ write: (_chunk, _encoding, done) => done() }),
})

const greet = defineJob('test.greet', z.object({ name: z.string() }))

describe('createInlineQueue', () => {
  it('validates payloads and runs the registered handler', async () => {
    const queue = createInlineQueue({ logger: silent })
    const handler = vi.fn(() => Promise.resolve())
    queue.register(greet, handler)

    await queue.enqueue(greet, { name: 'Aroha' })
    await queue.drain()

    expect(handler).toHaveBeenCalledWith({ name: 'Aroha' }, expect.objectContaining({ attempt: 1 }))
    await expect(queue.enqueue(greet, { name: 42 } as never)).rejects.toThrow()
  })

  it('drops duplicates with the same idempotency key', async () => {
    const queue = createInlineQueue({ logger: silent })
    const handler = vi.fn(() => Promise.resolve())
    queue.register(greet, handler)

    await queue.enqueue(greet, { name: 'Aroha' }, { idempotencyKey: 'once' })
    await queue.enqueue(greet, { name: 'Aroha' }, { idempotencyKey: 'once' })
    await queue.drain()

    expect(handler).toHaveBeenCalledOnce()
  })
})
