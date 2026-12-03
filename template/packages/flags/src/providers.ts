import { z } from 'zod'

/** Where raw flag values come from. Values are validated against the registry later. */
export interface FlagProvider {
  load(): Promise<Record<string, unknown>>
}

/** Fixed values, e.g. defaults plus overrides from FLAGS_STATIC_VALUES in local dev. */
export function staticFlagProvider(values: Record<string, unknown> = {}): FlagProvider {
  return { load: () => Promise.resolve(values) }
}

export interface AppConfigProviderOptions {
  application: string
  environment: string
  profile: string
  /**
   * The AppConfig Agent: the Lambda extension, or the agent sidecar on ECS. Both serve
   * the same local HTTP API, cache values and poll AppConfig, so a read costs no AWS
   * call and the app holds no AWS credentials for it.
   */
  agentUrl?: string
  timeoutMs?: number
  fetch?: typeof fetch
}

// AppConfig feature-flag profiles return { flagKey: { enabled, ...attributes } }.
const AppConfigFlags = z.record(
  z.string(),
  z.looseObject({ enabled: z.boolean(), value: z.unknown().optional() }),
)

/** Reads a feature-flag configuration profile through the AppConfig Agent. */
export function appConfigFlagProvider(options: AppConfigProviderOptions): FlagProvider {
  const agentUrl = options.agentUrl ?? 'http://localhost:2772'
  const doFetch = options.fetch ?? fetch
  const url = `${agentUrl}/applications/${encodeURIComponent(options.application)}/environments/${encodeURIComponent(options.environment)}/configurations/${encodeURIComponent(options.profile)}`

  return {
    async load() {
      const response = await doFetch(url, {
        signal: AbortSignal.timeout(options.timeoutMs ?? 1000),
      })
      if (!response.ok) throw new Error(`AppConfig agent returned ${response.status}`)
      const parsed = AppConfigFlags.parse(await response.json())
      // A flag with an attribute named `value` uses it; otherwise the flag is on/off.
      return Object.fromEntries(
        Object.entries(parsed).map(([key, flag]) => [key, flag.value ?? flag.enabled]),
      )
    },
  }
}
