import { createContext, useContext } from 'react'

/** The app's view of authentication, independent of the provider behind it. */
export type AuthState =
  | { status: 'unconfigured' }
  | { status: 'loading' }
  | { status: 'signed-out'; signIn: () => Promise<void> }
  | {
      status: 'signed-in'
      user: { name?: string; email?: string }
      signOut: () => void
      /** Undefined if the provider has no token for the API audience. */
      getAccessToken: () => Promise<string | undefined>
    }

export const AuthContext = createContext<AuthState>({ status: 'unconfigured' })

export function useAuth(): AuthState {
  return useContext(AuthContext)
}
