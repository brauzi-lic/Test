import { os, requestContext } from '../../base.ts'

export const system = {
  health: os.v1.system.health.handler(({ context }) =>
    context.services.system.health(requestContext(context)),
  ),
  flags: os.v1.system.flags.handler(({ context }) =>
    context.services.system.flags(requestContext(context)),
  ),
}
