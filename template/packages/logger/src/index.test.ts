import { Writable } from 'node:stream'
import { describe, expect, it } from 'vitest'
import { createLogger } from './index.ts'

function capture() {
  const lines: Record<string, unknown>[] = []
  const destination = new Writable({
    write(chunk: Buffer, _encoding, done) {
      lines.push(JSON.parse(chunk.toString()) as Record<string, unknown>)
      done()
    },
  })
  return { lines, destination }
}

describe('createLogger', () => {
  it('writes Datadog-shaped JSON and redacts secrets', () => {
    const { lines, destination } = capture()
    const logger = createLogger({
      service: 'minda-api',
      environment: 'test',
      version: '1.2.3',
      destination,
    })

    logger.info({ headers: { authorization: 'Bearer secret' } }, 'hello')

    expect(lines[0]).toMatchObject({
      level: 'info',
      message: 'hello',
      service: 'minda-api',
      env: 'test',
      version: '1.2.3',
      headers: { authorization: '[redacted]' },
    })
  })
})
