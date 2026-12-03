import { AppEnvironment, envBoolean, envList, parseEnv } from '@minda/schemas'
import { z } from 'zod'

const Env = z
  .object({
    APP_ENV: AppEnvironment.default('local'),
    SERVICE_NAME: z.string().default('minda-api'),
    SERVICE_VERSION: z.string().default('0.0.0-local'),
    PORT: z.coerce.number().int().positive().default(3000),

    LOG_LEVEL: z.enum(['trace', 'debug', 'info', 'warn', 'error', 'fatal']).default('info'),
    LOG_PRETTY: envBoolean.default(false),

    /** Browser origins allowed to call the API (the app, and hosts that embed it). */
    CORS_ORIGINS: envList.default([]),
    /** Serve /api/<version>/openapi.json. Handy locally; off in prod. */
    EXPOSE_OPENAPI: envBoolean.default(false),

    DATABASE_URL: z.string().min(1),
    DB_POOL_MAX: z.coerce.number().int().positive().default(5),
    DB_SSL: envBoolean.default(false),

    FDP_BASE_URL: z.url(),
    FDP_TIMEOUT_MS: z.coerce.number().int().positive().default(2000),

    S3_BUCKET: z.string().min(1),
    S3_REGION: z.string().default('ap-southeast-2'),
    S3_ENDPOINT: z.url().optional(),
    S3_FORCE_PATH_STYLE: envBoolean.default(false),
    S3_ACCESS_KEY_ID: z.string().optional(),
    S3_SECRET_ACCESS_KEY: z.string().optional(),

    /** Auth0 tenant domain, e.g. lic-dev.au.auth0.com. Unset: protected routes answer 401. */
    AUTH0_DOMAIN: z.string().optional(),
    /** Auth0 API identifier the access tokens are issued for. */
    AUTH0_AUDIENCE: z.string().optional(),

    FLAGS_PROVIDER: z.enum(['static', 'appconfig']).default('static'),
    /** JSON object of flag overrides for the static provider, e.g. {"example-banner":true}. */
    FLAGS_STATIC_VALUES: z
      .string()
      .default('{}')
      .transform((value, ctx) => {
        try {
          return z.record(z.string(), z.unknown()).parse(JSON.parse(value))
        } catch {
          ctx.addIssue({ code: 'custom', message: 'must be a JSON object' })
          return z.NEVER
        }
      }),
    APPCONFIG_AGENT_URL: z.url().default('http://localhost:2772'),
    APPCONFIG_APPLICATION: z.string().optional(),
    APPCONFIG_ENVIRONMENT: z.string().optional(),
    APPCONFIG_PROFILE: z.string().optional(),
  })
  .superRefine((env, ctx) => {
    if (env.APP_ENV !== 'local' && !(env.AUTH0_DOMAIN && env.AUTH0_AUDIENCE)) {
      ctx.addIssue({
        code: 'custom',
        message: 'AUTH0_DOMAIN and AUTH0_AUDIENCE are required outside local',
      })
    }
    if (
      env.FLAGS_PROVIDER === 'appconfig' &&
      !(env.APPCONFIG_APPLICATION && env.APPCONFIG_ENVIRONMENT && env.APPCONFIG_PROFILE)
    ) {
      ctx.addIssue({
        code: 'custom',
        message: 'APPCONFIG_APPLICATION/ENVIRONMENT/PROFILE are required',
      })
    }
  })

export type Env = z.output<typeof Env>

export function loadEnv(source: Record<string, string | undefined> = process.env): Env {
  return parseEnv(Env, source)
}
