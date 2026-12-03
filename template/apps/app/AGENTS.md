# @minda/app

Expo app with Expo Router, built for web only for now. Native builds are out of scope, but the code stays React Native so they can follow.

- Screens: `app/`, where the file path is the URL. `app/(authed)/` requires sign-in.
- Data: `useQuery(api.v1.<domain>.<route>.queryOptions())` with `useApi()`. No hand-written fetch calls.
- Client state: Zustand (`src/state/`). `app-mode.ts` decides standalone vs embedded (header hidden) and keeps it for the session.
- Auth: `useAuth()` from `src/auth/auth-context.ts`. The provider has platform variants (`AuthProvider.web.tsx`), so import it without an extension.
- Config: `src/config.ts` only (`EXPO_PUBLIC_*`, inlined at build time, never secret).
- UI primitives come from `@minda/ui` until the design system is chosen.
- Must not import services, infra or the API (`pnpm boundaries`).
