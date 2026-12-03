import type { Principal } from '@minda/schemas'
import { createRemoteJWKSet, jwtVerify } from 'jose'

/** Turns a bearer token into a verified principal, or throws. */
export type TokenVerifier = (token: string) => Promise<Principal>

export interface Auth0VerifierOptions {
  domain: string
  audience: string
}

/**
 * Verifies Auth0 access tokens: signature against the tenant's JWKS (cached by jose),
 * issuer, audience and expiry. Client-credentials tokens (other services, workers,
 * partners) become `service` principals; everything else is a `user`.
 */
export function createAuth0Verifier({ domain, audience }: Auth0VerifierOptions): TokenVerifier {
  const issuer = `https://${domain}/`
  const jwks = createRemoteJWKSet(new URL('.well-known/jwks.json', issuer))

  return async (token) => {
    const { payload } = await jwtVerify(token, jwks, { issuer, audience, algorithms: ['RS256'] })
    if (!payload.sub) throw new Error('token has no subject')

    const scopes = [
      ...(typeof payload.scope === 'string' ? payload.scope.split(' ').filter(Boolean) : []),
      ...(Array.isArray(payload.permissions) ? payload.permissions.map(String) : []),
    ]
    const kind = payload.gty === 'client-credentials' ? 'service' : 'user'
    return { kind, subject: payload.sub, scopes: [...new Set(scopes)] }
  }
}
