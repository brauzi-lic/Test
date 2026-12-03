import type { AccessLevel, Principal } from '@minda/schemas'

export interface AccessRequirement {
  level: AccessLevel
  /** Scopes the caller must hold, all of them. */
  scopes?: readonly string[]
}

export type AccessDecision =
  | { allowed: true }
  | { allowed: false; reason: 'unauthenticated' | 'forbidden'; missingScopes?: string[] }

/**
 * Pure access decision, so the same rule can run in the API and (to hide actions) in
 * the app. The API always decides for real; the app only mirrors it.
 */
export function checkAccess(
  principal: Principal | undefined,
  requirement: AccessRequirement,
): AccessDecision {
  if (requirement.level === 'public') return { allowed: true }
  if (!principal) return { allowed: false, reason: 'unauthenticated' }
  if (principal.kind !== requirement.level) return { allowed: false, reason: 'forbidden' }

  const missingScopes = (requirement.scopes ?? []).filter(
    (scope) => !principal.scopes.includes(scope),
  )
  if (missingScopes.length > 0) return { allowed: false, reason: 'forbidden', missingScopes }
  return { allowed: true }
}
