import { pingDb } from '@minda/db'
import { summariseHealth } from '@minda/domain/system'
import type { FlagValues } from '@minda/flags'
import { instantNow } from '@minda/schemas'
import type { DependencyCheck, HealthStatus } from '@minda/schemas'
import type { RequestContext, ServiceDeps } from '../context.ts'

const CHECK_TIMEOUT_MS = 2000
/** Without these the API can't serve anything useful. */
const CRITICAL = new Set(['database'])

async function runCheck(name: string, probe: () => Promise<unknown>): Promise<DependencyCheck> {
  const started = performance.now()
  let timer: ReturnType<typeof setTimeout> | undefined
  try {
    await Promise.race([
      probe(),
      new Promise((_, reject) => {
        timer = setTimeout(
          () => reject(new Error(`timed out after ${CHECK_TIMEOUT_MS}ms`)),
          CHECK_TIMEOUT_MS,
        )
      }),
    ])
    return { name, status: 'ok', latencyMs: Math.round(performance.now() - started) }
  } catch (error) {
    return {
      name,
      status: 'down',
      latencyMs: Math.round(performance.now() - started),
      detail: error instanceof Error ? error.message : 'check failed',
    }
  } finally {
    clearTimeout(timer)
  }
}

export function createSystemService(
  deps: Pick<ServiceDeps, 'db' | 'fdp' | 'storage' | 'flags' | 'runtime'>,
) {
  return {
    async health(ctx: RequestContext): Promise<HealthStatus> {
      const dependencies = await Promise.all([
        runCheck('database', () => pingDb(deps.db)),
        runCheck('fdp', () => deps.fdp.health()),
        runCheck('storage', () => deps.storage.ping()),
      ])
      const status = summariseHealth(dependencies, CRITICAL)
      if (status !== 'ok') ctx.logger.warn({ dependencies }, `health is ${status}`)
      return {
        status,
        environment: deps.runtime.environment,
        version: deps.runtime.version,
        checkedAt: instantNow(),
        dependencies,
      }
    },

    flags(_ctx: RequestContext): Promise<FlagValues> {
      return deps.flags.getValues()
    },
  }
}

export type SystemService = ReturnType<typeof createSystemService>
