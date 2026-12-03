import { v1 } from './v1/index.ts'

/**
 * The whole API contract, one key per major version. A breaking change goes into a new
 * version folder (`v2/`) next to the old one, so existing clients keep working until
 * they move. Non-breaking changes are made in place; the drift check tells them apart.
 */
export const contract = { v1 }
export type Contract = typeof contract
export type ApiVersion = keyof Contract

/** Bump the major for a breaking change (see docs/architecture/api-versioning.md). */
export const CONTRACT_VERSION = '1.0.0'

export type { RouteMeta } from './base.ts'
export { listRoutes, type ContractRoute } from './traverse.ts'
