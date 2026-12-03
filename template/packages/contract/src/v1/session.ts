import { Principal } from '@minda/schemas'
import { base } from '../base.ts'

export const session = {
  me: base
    .route({ method: 'GET', path: '/session/me', tags: ['session'], summary: 'Current caller' })
    .output(Principal),
}
