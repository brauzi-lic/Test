import type { Db } from '@minda/db'
import type { FdpClient } from '@minda/fdp'
import type { FlagService, Flags } from '@minda/flags'
import type { JobQueue } from '@minda/jobs'
import type { Logger } from '@minda/logger'
import type { AppEnvironment, Principal } from '@minda/schemas'
import type { ObjectStorage } from '@minda/storage'

/**
 * Everything a service may depend on, built once per process by the app's composition
 * root (apps/api/src/container.ts) and passed in. Services never import a concrete
 * client or read configuration themselves, so tests hand them fakes and a worker can
 * reuse them unchanged. Each service takes only the parts it needs (`Pick<...>`).
 */
export interface ServiceDeps {
  db: Db
  fdp: FdpClient
  storage: ObjectStorage
  flags: FlagService<Flags>
  jobs: JobQueue
  logger: Logger
  runtime: { environment: AppEnvironment; version: string }
}

/** Per-request information. Built by the API (or a job runner) for each call. */
export interface RequestContext {
  requestId: string
  logger: Logger
  principal?: Principal
}
