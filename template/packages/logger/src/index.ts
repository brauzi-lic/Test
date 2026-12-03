import { pino } from 'pino'
import type { DestinationStream, Logger as PinoLogger, LoggerOptions } from 'pino'

export type Logger = PinoLogger

export interface CreateLoggerOptions {
  /** Datadog `service`. */
  service: string
  /** Datadog `env`. */
  environment: string
  /** Datadog `version`. */
  version: string
  level?: string
  /** Human-readable output for local development. Never in deployed environments. */
  pretty?: boolean
  /** Where to write. Defaults to stdout; tests pass a stream. */
  destination?: DestinationStream
}

// Values that must never reach a log line.
const REDACT_PATHS = [
  'authorization',
  'headers.authorization',
  'req.headers.authorization',
  'req.headers.cookie',
  '*.password',
  '*.token',
  '*.accessToken',
  '*.refreshToken',
  '*.secret',
]

/**
 * The one logger for every runtime. It always writes structured JSON to stdout, which
 * is what the Datadog Agent (ECS) and the Datadog Lambda extension collect. Turning
 * Datadog on adds tracing (dd-trace) and log/trace correlation without changing this
 * code; see docs/architecture/observability.md.
 */
export function createLogger(options: CreateLoggerOptions): Logger {
  const base: LoggerOptions = {
    level: options.level ?? 'info',
    // Datadog's reserved attributes, so unified service tagging works from stdout.
    base: { service: options.service, env: options.environment, version: options.version },
    messageKey: 'message',
    timestamp: pino.stdTimeFunctions.isoTime,
    redact: { paths: REDACT_PATHS, censor: '[redacted]' },
  }

  if (options.pretty) {
    return pino({
      ...base,
      transport: {
        target: 'pino-pretty',
        options: { messageKey: 'message', ignore: 'pid,hostname,service,env,version' },
      },
    })
  }

  // String levels ("info") rather than numbers, which Datadog maps to log status.
  const json: LoggerOptions = { ...base, formatters: { level: (label) => ({ level: label }) } }
  return options.destination ? pino(json, options.destination) : pino(json)
}
