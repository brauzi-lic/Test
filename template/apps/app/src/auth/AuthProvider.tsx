import type { ReactNode } from 'react'
import { AuthContext } from './auth-context.ts'

/**
 * Native builds (not yet in scope). Metro picks AuthProvider.web.tsx for the web build.
 * When mobile starts, this becomes react-native-auth0 behind the same AuthState.
 */
export function AuthProvider({ children }: { children: ReactNode }) {
  return <AuthContext.Provider value={{ status: 'unconfigured' }}>{children}</AuthContext.Provider>
}
