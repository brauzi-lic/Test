// Long-lived server: ECS (Fargate) tasks and local development.
import { serve } from '@hono/node-server'
import { createContainer } from '../container.ts'
import { loadEnv } from '../env.ts'
import { createApp } from '../http/app.ts'

const container = createContainer(loadEnv())
const { logger, env } = container

const server = serve({ fetch: createApp(container).fetch, port: env.PORT }, ({ port }) => {
  logger.info({ port }, `API listening on http://localhost:${port}`)
})

// ECS sends SIGTERM before stopping a task: finish in-flight requests, then close pools.
for (const signal of ['SIGTERM', 'SIGINT'] as const) {
  process.once(signal, () => {
    logger.info({ signal }, 'shutting down')
    server.close(() => {
      void container.close().finally(() => process.exit(0))
    })
  })
}
