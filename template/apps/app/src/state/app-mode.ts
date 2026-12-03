import { create } from 'zustand'
import { createJSONStorage, persist } from 'zustand/middleware'
import type { StateStorage } from 'zustand/middleware'

/**
 * `standalone`: MINDA as its own SPA, with its header and navigation.
 * `embedded`: inside another app (legacy MINDA, the mobile app's web view), which owns
 * the chrome, so ours is hidden.
 */
export type AppMode = 'standalone' | 'embedded'

export interface ModeSignals {
  /** `window.location.search`. */
  search: string
  /** Running inside an iframe. */
  isFramed: boolean
  /** Running inside a React Native WebView. */
  hasNativeBridge: boolean
}

/** An explicit `?mode=` wins; otherwise being framed or in a web view means embedded. */
export function detectAppMode(signals: ModeSignals): AppMode | undefined {
  const requested = new URLSearchParams(signals.search).get('mode')
  if (requested === 'embedded' || requested === 'standalone') return requested
  if (signals.isFramed || signals.hasNativeBridge) return 'embedded'
  return undefined
}

interface AppModeState {
  mode: AppMode
  setMode: (mode: AppMode) => void
}

const memory = new Map<string, string>()
const memoryStorage: StateStorage = {
  getItem: (key) => memory.get(key) ?? null,
  setItem: (key, value) => void memory.set(key, value),
  removeItem: (key) => void memory.delete(key),
}

/**
 * Kept in sessionStorage, so the mode survives navigation and reloads within the tab
 * even after the `?mode=` parameter is gone from the URL.
 */
export const useAppMode = create<AppModeState>()(
  persist(
    (set) => ({
      mode: 'standalone',
      setMode: (mode) => set({ mode }),
    }),
    {
      name: 'minda.app-mode',
      storage: createJSONStorage(() =>
        typeof sessionStorage === 'undefined' ? memoryStorage : sessionStorage,
      ),
    },
  ),
)

/** Call once at startup, before the first render. */
export function initialiseAppMode(): void {
  if (typeof window === 'undefined') return
  const detected = detectAppMode({
    search: window.location.search,
    isFramed: window.self !== window.top,
    hasNativeBridge: 'ReactNativeWebView' in window,
  })
  if (detected) useAppMode.getState().setMode(detected)
}
