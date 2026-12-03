import type { DependencyCheck, OverallStatus } from '@minda/schemas'

/**
 * Overall health from individual dependency checks. A critical dependency being down
 * means the service is down; anything else down means it is degraded but still useful.
 */
export function summariseHealth(
  checks: readonly DependencyCheck[],
  critical: ReadonlySet<string>,
): OverallStatus {
  const down = checks.filter((check) => check.status === 'down')
  if (down.some((check) => critical.has(check.name))) return 'down'
  return down.length > 0 ? 'degraded' : 'ok'
}
