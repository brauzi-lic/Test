import { Slot } from 'expo-router'
import { ApiProvider } from '../src/api/ApiProvider.tsx'
import { AuthProvider } from '../src/auth/AuthProvider'
import { AppShell } from '../src/components/AppShell.tsx'
import { initialiseAppMode } from '../src/state/app-mode.ts'

// Decide standalone vs embedded before the first render, so the header never flashes.
initialiseAppMode()

export default function RootLayout() {
  return (
    <AuthProvider>
      <ApiProvider>
        <AppShell>
          <Slot />
        </AppShell>
      </ApiProvider>
    </AuthProvider>
  )
}
