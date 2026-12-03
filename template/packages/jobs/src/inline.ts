import { randomUUID } from 'node:crypto'
import type { Logger } from '@minda/logger'
import type { z } from 'zod'
import type { EnqueueOptions, JobDefinition, JobHandler, JobQueue } from './index.ts'

export interface InlineQueueOptions {
  logger: Logger
}

export interface InlineQueue extends JobQueue {
  register<TSchema extends z.ZodType>(
    job: JobDefinition<string, TSchema>,
    handler: JobHandler<TSchema>,
  ): void
  /** Resolves once every job enqueued so far has finished. For tests. */
  drain(): Promise<void>
}

/**
 * Runs jobs in-process, after the current request. For local development and tests:
 * nothing is persisted, so a crash loses queued jobs. Deployed environments use the
 * SQS (or later Temporal) adapter behind the same JobQueue interface.
 */
export function createInlineQueue({ logger }: InlineQueueOptions): InlineQueue {
  const handlers = new Map<string, { job: JobDefinition; handler: JobHandler }>()
  const seen = new Set<string>()
  const running = new Set<Promise<void>>()

  return {
    register(job, handler) {
      handlers.set(job.name, { job, handler })
    },

    async enqueue(job, payload, options: EnqueueOptions = {}) {
      const id = randomUUID()
      const parsed: unknown = await job.payload.parseAsync(payload)
      if (options.idempotencyKey) {
        const key = `${job.name}:${options.idempotencyKey}`
        if (seen.has(key)) return { id }
        seen.add(key)
      }

      const run = async () => {
        await new Promise((resolve) => setTimeout(resolve, (options.delaySeconds ?? 0) * 1000))
        const entry = handlers.get(job.name)
        if (!entry) {
          logger.warn({ job: job.name, id }, 'no handler registered for job')
          return
        }
        try {
          await entry.handler(parsed, { id, attempt: 1 })
          logger.info({ job: job.name, id }, 'job completed')
        } catch (error) {
          logger.error({ job: job.name, id, err: error }, 'job failed')
        }
      }
      const task = run().finally(() => running.delete(task))
      running.add(task)
      return { id }
    },

    async drain() {
      while (running.size > 0) await Promise.all(running)
    },
  }
}
