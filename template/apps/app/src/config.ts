import { z } from 'zod'

// EXPO_PUBLIC_* variables are inlined at build time and must be read by their full
// literal name, so they are read only here and validated once.
const auth0Domain = process.env.EXPO_PUBLIC_AUTH0_DOMAIN
const auth0ClientId = process.env.EXPO_PUBLIC_AUTH0_CLIENT_ID
const auth0Audience = process.env.EXPO_PUBLIC_AUTH0_AUDIENCE

const PublicConfig = z.object({
  apiUrl: z.url(),
  /** Unset until an Auth0 SPA application exists for this environment. */
  auth0: z
    .object({ domain: z.string().min(1), clientId: z.string().min(1), audience: z.string().min(1) })
    .optional(),
})

export const config = PublicConfig.parse({
  apiUrl: process.env.EXPO_PUBLIC_API_URL || 'http://api.localhost',
  auth0:
    auth0Domain && auth0ClientId && auth0Audience
      ? { domain: auth0Domain, clientId: auth0ClientId, audience: auth0Audience }
      : undefined,
})
