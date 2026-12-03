import { Auth0Provider, useAuth0 } from '@auth0/auth0-react'
import type { AppState } from '@auth0/auth0-react'
import { router } from 'expo-router'
import { useMemo } from 'react'
import type { ReactNode } from 'react'
import { config } from '../config.ts'
import { AuthContext } from './auth-context.ts'
import type { AuthState } from './auth-context.ts'

/**
 * Auth0 for the web build. Tokens stay in memory and refresh tokens (rotating) keep the
 * session alive. Embedded mode will need a token hand-off from the host app instead of
 * a redirect, because Auth0's login page refuses to render inside an iframe.
 */
export function AuthProvider({ children }: { children: ReactNode }) {
  if (!config.auth0) {
    return (
      <AuthContext.Provider value={{ status: 'unconfigured' }}>{children}</AuthContext.Provider>
    )
  }

  return (
    <Auth0Provider
      domain={config.auth0.domain}
      clientId={config.auth0.clientId}
      authorizationParams={{
        redirect_uri: window.location.origin,
        audience: config.auth0.audience,
      }}
      useRefreshTokens
      onRedirectCallback={(appState?: AppState) => router.replace(appState?.returnTo ?? '/')}
    >
      <Auth0Bridge>{children}</Auth0Bridge>
    </Auth0Provider>
  )
}

function Auth0Bridge({ children }: { children: ReactNode }) {
  const { isLoading, isAuthenticated, user, loginWithRedirect, logout, getAccessTokenSilently } =
    useAuth0()

  const value = useMemo<AuthState>(() => {
    if (isLoading) return { status: 'loading' }
    if (!isAuthenticated) {
      return {
        status: 'signed-out',
        signIn: () => loginWithRedirect({ appState: { returnTo: window.location.pathname } }),
      }
    }
    return {
      status: 'signed-in',
      user: { name: user?.name, email: user?.email },
      signOut: () => void logout({ logoutParams: { returnTo: window.location.origin } }),
      getAccessToken: () => getAccessTokenSilently(),
    }
  }, [isLoading, isAuthenticated, user, loginWithRedirect, logout, getAccessTokenSilently])

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}
