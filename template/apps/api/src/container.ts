import { createDb } from '@minda/db'
import { createFdpClient } from '@minda/fdp'
import { appConfigFlagProvider, createFlagService, flags, staticFlagProvider } from '@minda/flags'
import { createInlineQueue } from '@minda/jobs'
import { createLogger } from '@minda/logger'
import { createServices } from '@minda/services'
import { createObjectStorage } from '@minda/storage'
import { createAuth0Verifier } from './auth/auth0.ts'
import type { Env } from './env.ts'

/**
 * The composition root: the only place that knows which concrete client backs each
 * dependency. Built once per process (Lambda cold start or ECS task start), then shared
 * by every request. Swapping an implementation (inline jobs -> SQS, static flags ->
 * AppConfig) happens here and nowhere else.
 */
export function createContainer(env: Env) {
  const logger = createLogger({
    service: env.SERVICE_NAME,
    environment: env.APP_ENV,
    version: env.SERVICE_VERSION,
    level: env.LOG_LEVEL,
    pretty: env.LOG_PRETTY,
  })

  const { db, close: closeDb } = createDb({
    connectionString: env.DATABASE_URL,
    maxConnections: env.DB_POOL_MAX,
    ssl: env.DB_SSL,
  })

  const fdp = createFdpClient({ baseUrl: env.FDP_BASE_URL, timeoutMs: env.FDP_TIMEOUT_MS })

  const storage = createObjectStorage({
    bucket: env.S3_BUCKET,
    region: env.S3_REGION,
    endpoint: env.S3_ENDPOINT,
    forcePathStyle: env.S3_FORCE_PATH_STYLE,
    credentials:
      env.S3_ACCESS_KEY_ID && env.S3_SECRET_ACCESS_KEY
        ? { accessKeyId: env.S3_ACCESS_KEY_ID, secretAccessKey: env.S3_SECRET_ACCESS_KEY }
        : undefined,
  })

  const flagService = createFlagService({
    registry: flags,
    provider:
      env.FLAGS_PROVIDER === 'appconfig'
        ? appConfigFlagProvider({
            agentUrl: env.APPCONFIG_AGENT_URL,
            application: env.APPCONFIG_APPLICATION ?? '',
            environment: env.APPCONFIG_ENVIRONMENT ?? '',
            profile: env.APPCONFIG_PROFILE ?? '',
          })
        : staticFlagProvider(env.FLAGS_STATIC_VALUES),
    onError: (err) => logger.warn({ err }, 'flag provider failed; serving last known values'),
    onInvalid: (keys) => logger.warn({ keys }, 'flag values had the wrong type; using defaults'),
  })

  // In-process until the SQS adapter lands (docs/architecture/background-jobs.md).
  const jobs = createInlineQueue({ logger })

  const services = createServices({
    db,
    fdp,
    storage,
    flags: flagService,
    jobs,
    logger,
    runtime: { environment: env.APP_ENV, version: env.SERVICE_VERSION },
  })

  const verifyToken =
    env.AUTH0_DOMAIN && env.AUTH0_AUDIENCE
      ? createAuth0Verifier({ domain: env.AUTH0_DOMAIN, audience: env.AUTH0_AUDIENCE })
      : undefined

  return {
    env,
    logger,
    services,
    verifyToken,
    async close() {
      await closeDb()
    },
  }
}

export type Container = ReturnType<typeof createContainer>
