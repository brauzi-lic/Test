# Background jobs

Work that shouldn't happen inside a request (CSV imports, the monthly billing run, calls that may take a while, fan-out to other systems) goes through one interface:

```ts
// @minda/jobs
interface JobQueue {
  enqueue(job, payload, { idempotencyKey?, delaySeconds? }): Promise<{ id: string }>
}
```

Callers define jobs with `defineJob(name, zodSchema)` next to the service that owns them, and only ever call `enqueue`. Which technology runs the job is decided in the composition root (`apps/api/src/container.ts`), so moving a job from SQS to Temporal changes one adapter and no call sites.

**Today:** `createInlineQueue` runs jobs in-process. That's fine for local development and tests, but not durable.

**Next:** the SQS adapter below. **Later, where orchestration is needed:** Temporal.

---

## Pattern A: SQS + SNS (start here)

```text
request ──► service ──► DB transaction ──┬─ business rows
                                         └─ outbox row (job name, payload, idempotency key)
                                                │  (same transaction: no lost or phantom jobs)
outbox relay (Lambda on a schedule / ECS loop) ─┘
        │
        ├── SQS queue per job type ──► worker (Lambda for short jobs, Fargate for long)
        │       └── DLQ after N attempts ──► alarm
        └── SNS topic per domain event ──► SQS queue per subscriber (fan-out)
```

- **Outbox, not direct sends.** The job is written in the same transaction as the change that caused it, then a relay publishes it. A rolled-back request never enqueues, and a crash after commit never loses a job.
- **One queue per job type**, so retries, visibility timeouts, concurrency and DLQs can be tuned separately.
- **SNS for events, SQS for work.** A domain event that several consumers care about (e.g. `paddock.boundary-changed`) is published to an SNS topic, and each consumer has its own SQS queue subscribed to it. A slow consumer then never holds back the others.
- **Idempotent handlers.** SQS delivers at least once. Handlers use the idempotency key (FIFO queues use `MessageDeduplicationId`; standard queues keep a processed-keys table) and make their effects repeatable.
- **Payloads are validated on both ends** with the job's Zod schema. Large payloads go to S3, and the message carries the key.
- **Workers reuse services.** A worker is another composition root around the same `@minda/services`, so a job runs the same code paths a request would.

Good for independent, retryable units of work. Weak at multi-step processes with state ("import, wait for approval, then post to the FDP, then email").

## Pattern B: Temporal (target for orchestration)

```text
service ──enqueue──► Temporal adapter ──► startWorkflow(workflowId = idempotencyKey)
                                              │
                         Temporal (Cloud or self-hosted) keeps workflow state
                                              │
                     worker on Fargate: workflows (deterministic) + activities (I/O)
                                              └── activities call @minda/services
```

- **The workflow ID is the idempotency key**, so starting the same job twice is a no-op.
- **Workflows** are deterministic orchestration: steps, timers, waiting for signals (e.g. a user's approval), compensation on failure. **Activities** do the I/O and call the same services as the API.
- **Retries, timeouts and history are built in** and visible in the Temporal UI, instead of hand-built state machines over queues.
- **Schedules** replace cron for recurring jobs (billing day, nightly recalculations).
- Workers are long-running, so they run on Fargate, not Lambda. The API only starts workflows and sends signals.
- **Start after commit:** the adapter starts workflows from an `onCommit` hook, or from the outbox relay, so a rolled-back request starts nothing.

## Choosing

| Situation                                                               | Use                                       |
| ----------------------------------------------------------------------- | ----------------------------------------- |
| Fire-and-forget, independent, retryable                                 | SQS                                       |
| Several systems react to the same event                                 | SNS → SQS per subscriber                  |
| Multi-step, long-running, waits on people or timers, needs compensation | Temporal                                  |
| High-volume event streams with replay                                   | Neither yet; revisit Kafka if it comes up |

The same `JobQueue` interface fronts SQS and Temporal, so the choice can be made per job type and changed later.
