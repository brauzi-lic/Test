# Observability

## The logger

`@minda/logger` (pino) is the only logger, in every runtime and environment. It writes one JSON object per line to stdout, with:

- `service`, `env`, `version`: Datadog's unified service tags, so logs group correctly with no agent-side remapping
- `message`, string `level` (`info`, `error`, ...), ISO `time`
- `requestId` on every line written during a request (from `x-request-id`, or generated and echoed back)
- redaction of authorisation headers, cookies, tokens, passwords and secrets

Locally, `LOG_PRETTY=true` switches to human-readable output. Never turn it on in deployed environments.

Log with structured fields, not interpolated strings: `logger.info({ farmId, paddocks: 12 }, 'cover recorded')`.

## Switching Datadog on

Nothing in the application code changes. The logger already writes what Datadog ingests, and dd-trace adds traces and joins logs to them (`dd.trace_id`, `dd.span_id`) automatically.

**ECS (Fargate):** run the Datadog Agent as a sidecar, ship container stdout to it (FireLens or the agent's log collection), and in the API image:

```sh
pnpm add dd-trace --filter @minda/api   # review its build scripts in allowBuilds
NODE_OPTIONS="--import dd-trace/initialize.mjs"
DD_TRACE_ENABLED=true DD_LOGS_INJECTION=true
DD_SERVICE=minda-api DD_ENV=<env> DD_VERSION=<version>
```

**Lambda:** add the Datadog Lambda extension and the Node.js layer in infrastructure. The extension collects stdout and the layer instruments the handler, with the same `DD_*` variables.

Until then, logs go to stdout, which CloudWatch keeps on both runtimes.

## What to measure first

- request rate, error rate and latency per route (from the request log line, and from traces once on)
- FDP call latency and failures. The FDP is on the request path, so its failures are MINDA's failures.
- `/ready` dependency status
- job queue depth and DLQ size, once jobs leave the inline queue
