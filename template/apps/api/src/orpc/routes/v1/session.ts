import { os, requestContext } from '../../base.ts'

export const session = {
  me: os.v1.session.me.handler(({ context }) =>
    context.services.session.me(requestContext(context)),
  ),
}
