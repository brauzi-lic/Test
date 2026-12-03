import { os } from './base.ts'
import { session } from './routes/v1/session.ts'
import { system } from './routes/v1/system.ts'

/**
 * The implementation of every contract route, one file per version and domain
 * (routes/<version>/<domain>.ts). `os.router` fails to typecheck if any route in the
 * contract is missing or returns the wrong shape.
 */
export const router = os.router({
  v1: { session, system },
})

export type Router = typeof router
