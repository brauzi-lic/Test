import type { FlagProvider } from './providers.ts'
import type { FlagRegistry, FlagValuesOf } from './registry.ts'

export interface FlagEvaluation<R extends FlagRegistry> {
  values: FlagValuesOf<R>
  /** Keys whose provided value had the wrong type; their defaults were used instead. */
  invalid: string[]
}

/** Defaults overlaid with provided values of the right type. Unknown keys are ignored. */
export function evaluateFlags<R extends FlagRegistry>(
  registry: R,
  provided: Record<string, unknown>,
): FlagEvaluation<R> {
  const values: Record<string, unknown> = {}
  const invalid: string[] = []
  for (const [key, definition] of Object.entries(registry)) {
    const value = provided[key]
    if (value === undefined) {
      values[key] = definition.default
    } else if (typeof value === definition.type) {
      values[key] = value
    } else {
      values[key] = definition.default
      invalid.push(key)
    }
  }
  return { values: values as FlagValuesOf<R>, invalid }
}

export interface FlagService<R extends FlagRegistry> {
  getValues(): Promise<FlagValuesOf<R>>
}

export interface CreateFlagServiceOptions<R extends FlagRegistry> {
  registry: R
  provider: FlagProvider
  cacheTtlMs?: number
  onError?: (error: unknown) => void
  onInvalid?: (keys: string[]) => void
}

/**
 * Cached flag reads. If the provider fails, the last good values are kept, or the
 * registry defaults if there are none, so an outage never turns a feature on by surprise.
 */
export function createFlagService<R extends FlagRegistry>(
  options: CreateFlagServiceOptions<R>,
): FlagService<R> {
  const ttl = options.cacheTtlMs ?? 30_000
  let cached: { values: FlagValuesOf<R>; at: number } | undefined

  return {
    async getValues() {
      if (cached && Date.now() - cached.at < ttl) return cached.values
      try {
        const { values, invalid } = evaluateFlags(options.registry, await options.provider.load())
        if (invalid.length > 0) options.onInvalid?.(invalid)
        cached = { values, at: Date.now() }
        return values
      } catch (error) {
        options.onError?.(error)
        return cached?.values ?? evaluateFlags(options.registry, {}).values
      }
    },
  }
}
