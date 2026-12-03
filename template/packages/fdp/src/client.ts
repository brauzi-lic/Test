import { z } from 'zod'

export type FdpErrorKind = 'timeout' | 'unavailable' | 'http' | 'invalid-response'

/** A failed FDP call, classified so callers can decide what to tell the user. */
export class FdpError extends Error {
  readonly kind: FdpErrorKind
  readonly status: number | undefined

  constructor(kind: FdpErrorKind, message: string, status?: number, options?: ErrorOptions) {
    super(message, options)
    this.name = 'FdpError'
    this.kind = kind
    this.status = status
  }
}

export interface FdpClientOptions {
  baseUrl: string
  /** The FDP sits on MINDA's request path, so calls fail fast. */
  timeoutMs?: number
  /** Extra attempts for idempotent (GET) calls on network errors and 5xx. */
  retries?: number
  /** Auth0 M2M access token for the FDP API, once it requires one. */
  getAccessToken?: () => Promise<string>
  fetch?: typeof fetch
}

export const FdpHealth = z.looseObject({ status: z.literal('ok') })
export type FdpHealth = z.infer<typeof FdpHealth>

/**
 * Hand-written base wiring for the FDP API. Once the FDPs publish their OpenAPI
 * contract, the generated client lives in src/generated/ and calls go through `request`
 * (or replace it), keeping timeouts, retries and response validation in one place.
 */
export function createFdpClient(options: FdpClientOptions) {
  const doFetch = options.fetch ?? fetch
  const timeoutMs = options.timeoutMs ?? 2000
  const retries = options.retries ?? 1
  const baseUrl = options.baseUrl.replace(/\/$/, '')

  async function request<T extends z.ZodType>(
    schema: T,
    path: string,
    init: RequestInit = {},
  ): Promise<z.output<T>> {
    const method = (init.method ?? 'GET').toUpperCase()
    const attempts = method === 'GET' ? retries + 1 : 1
    const headers = new Headers(init.headers)
    headers.set('accept', 'application/json')
    if (options.getAccessToken)
      headers.set('authorization', `Bearer ${await options.getAccessToken()}`)

    let lastError: FdpError | undefined
    for (let attempt = 1; attempt <= attempts; attempt++) {
      let response: Response
      try {
        response = await doFetch(`${baseUrl}${path}`, {
          ...init,
          method,
          headers,
          signal: AbortSignal.timeout(timeoutMs),
        })
      } catch (error) {
        const timedOut = error instanceof DOMException && error.name === 'TimeoutError'
        lastError = new FdpError(
          timedOut ? 'timeout' : 'unavailable',
          timedOut ? `FDP did not respond within ${timeoutMs}ms` : 'FDP is unreachable',
          undefined,
          { cause: error },
        )
        continue
      }

      if (response.status >= 500) {
        lastError = new FdpError('http', `FDP returned ${response.status}`, response.status)
        continue
      }
      if (!response.ok) {
        throw new FdpError('http', `FDP returned ${response.status}`, response.status)
      }

      const parsed = schema.safeParse(await response.json().catch(() => undefined))
      if (!parsed.success) {
        throw new FdpError(
          'invalid-response',
          `Unexpected FDP response for ${method} ${path}`,
          response.status,
          {
            cause: parsed.error,
          },
        )
      }
      return parsed.data
    }
    throw lastError ?? new FdpError('unavailable', 'FDP request failed')
  }

  return {
    request,
    health: () => request(FdpHealth, '/health'),
  }
}

export type FdpClient = ReturnType<typeof createFdpClient>
