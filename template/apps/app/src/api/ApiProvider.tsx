import { createApiClient, createApiQueryUtils } from '@minda/api-client'
import type { ApiQueryUtils } from '@minda/api-client'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { createContext, useContext, useMemo, useState } from 'react'
import type { ReactNode } from 'react'
import { useAuth } from '../auth/auth-context.ts'
import { config } from '../config.ts'

const ApiContext = createContext<ApiQueryUtils | undefined>(undefined)

/** TanStack Query plus the typed API client, with the signed-in user's token attached. */
export function ApiProvider({ children }: { children: ReactNode }) {
  const auth = useAuth()
  const [queryClient] = useState(
    () =>
      new QueryClient({ defaultOptions: { queries: { retry: 1, refetchOnWindowFocus: false } } }),
  )

  const getAccessToken = auth.status === 'signed-in' ? auth.getAccessToken : undefined
  const api = useMemo(
    () => createApiQueryUtils(createApiClient({ baseUrl: config.apiUrl, getAccessToken })),
    [getAccessToken],
  )

  return (
    <QueryClientProvider client={queryClient}>
      <ApiContext.Provider value={api}>{children}</ApiContext.Provider>
    </QueryClientProvider>
  )
}

/** Typed query options for every route, e.g. `useQuery(api.v1.system.health.queryOptions())`. */
export function useApi(): ApiQueryUtils {
  const api = useContext(ApiContext)
  if (!api) throw new Error('useApi must be used inside <ApiProvider>')
  return api
}
