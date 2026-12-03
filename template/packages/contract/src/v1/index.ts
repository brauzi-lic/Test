import { base } from '../base.ts'
import { session } from './session.ts'
import { system } from './system.ts'

/** Version 1 of the API. Every path is served under `/v1/...`. */
export const v1 = base.prefix('/v1').router({
  session,
  system,
})
