import { describe, expect, it, vi } from 'vitest'
import { z } from 'zod'
import { createFdpClient, FdpError } from './client.ts'

const baseUrl = 'http://fdp.test'

describe('createFdpClient', () => {
  it('validates the health response', async () => {
    const fetchMock = vi.fn<typeof fetch>(() => Promise.resolve(Response.json({ status: 'ok' })))
    const fdp = createFdpClient({ baseUrl, fetch: fetchMock })
    await expect(fdp.health()).resolves.toMatchObject({ status: 'ok' })
    expect(fetchMock.mock.calls[0]?.[0]).toBe('http://fdp.test/health')
  })

  it('rejects responses that do not match the schema', async () => {
    const fdp = createFdpClient({
      baseUrl,
      fetch: () => Promise.resolve(Response.json({ status: 'starting' })),
    })
    await expect(fdp.health()).rejects.toMatchObject({ kind: 'invalid-response' })
  })

  it('retries idempotent calls on 5xx, then gives up', async () => {
    const fetchMock = vi.fn<typeof fetch>(() =>
      Promise.resolve(new Response(null, { status: 503 })),
    )
    const fdp = createFdpClient({ baseUrl, retries: 2, fetch: fetchMock })
    await expect(fdp.health()).rejects.toBeInstanceOf(FdpError)
    expect(fetchMock).toHaveBeenCalledTimes(3)
  })

  it('does not retry writes', async () => {
    const fetchMock = vi.fn<typeof fetch>(() =>
      Promise.resolve(new Response(null, { status: 503 })),
    )
    const fdp = createFdpClient({ baseUrl, retries: 2, fetch: fetchMock })
    await expect(fdp.request(z.unknown(), '/things', { method: 'POST' })).rejects.toMatchObject({
      kind: 'http',
    })
    expect(fetchMock).toHaveBeenCalledOnce()
  })
})
