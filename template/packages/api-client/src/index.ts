import type { Contract } from '@minda/contract'
import { createORPCClient } from '@orpc/client'
import { RPCLink } from '@orpc/client/fetch'
import type { ContractRouterClient } from '@orpc/contract'
import { createTanstackQueryUtils } from '@orpc/tanstack-query'

/** A typed client for the whole API, derived from the contract alone. */
export type ApiClient = ContractRouterClient<Contract>

export interface ApiClientOptions {
  /** API origin, e.g. http://api.localhost. */
  baseUrl: string
  /** Returns the caller's access token, or undefined when signed out. */
  getAccessToken?: () => Promise<string | undefined>
  fetch?: typeof fetch
}

export function createApiClient(options: ApiClientOptions): ApiClient {
  const link = new RPCLink({
    url: `${options.baseUrl.replace(/\/$/, '')}/rpc`,
    headers: async () => {
      const token = await options.getAccessToken?.()
      return token ? { authorization: `Bearer ${token}` } : {}
    },
    fetch: options.fetch,
  })
  return createORPCClient<ApiClient>(link)
}

/** TanStack Query options/keys for every route: `api.v1.system.health.queryOptions()`. */
export function createApiQueryUtils(client: ApiClient) {
  return createTanstackQueryUtils(client)
}

export type ApiQueryUtils = ReturnType<typeof createApiQueryUtils>
