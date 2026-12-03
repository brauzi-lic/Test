import type { z } from 'zod'

/**
 * A kind of background job: a name and the payload schema. Jobs are defined next to the
 * domain service that owns them; this package only carries them.
 */
export interface JobDefinition<
  TName extends string = string,
  TSchema extends z.ZodType = z.ZodType,
> {
  name: TName
  payload: TSchema
}

export function defineJob<const TName extends string, TSchema extends z.ZodType>(
  name: TName,
  payload: TSchema,
): JobDefinition<TName, TSchema> {
  return { name, payload }
}

export interface EnqueueOptions {
  /** Same key, same job: the queue drops duplicates (SQS dedupe id, Temporal workflow id). */
  idempotencyKey?: string
  delaySeconds?: number
}

/**
 * The seam between callers and the queueing technology. Callers never import SQS or
 * Temporal; moving a job between them swaps the adapter, not the call sites. See
 * docs/architecture/background-jobs.md.
 */
export interface JobQueue {
  enqueue<TSchema extends z.ZodType>(
    job: JobDefinition<string, TSchema>,
    payload: z.input<TSchema>,
    options?: EnqueueOptions,
  ): Promise<{ id: string }>
}

export type JobHandler<TSchema extends z.ZodType = z.ZodType> = (
  payload: z.output<TSchema>,
  meta: { id: string; attempt: number },
) => Promise<void>

export { createInlineQueue } from './inline.ts'
export type { InlineQueue, InlineQueueOptions } from './inline.ts'
