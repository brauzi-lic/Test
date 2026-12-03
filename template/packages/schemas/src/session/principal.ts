import { z } from 'zod'

/** Who a route may be called by. Routes default to `user`; `public` must be stated. */
export const AccessLevel = z.enum(['public', 'user', 'service'])
export type AccessLevel = z.infer<typeof AccessLevel>

/** The verified caller of a request: a signed-in person or another service (Auth0 M2M). */
export const Principal = z.discriminatedUnion('kind', [
  z.object({
    kind: z.literal('user'),
    subject: z.string(),
    scopes: z.array(z.string()),
  }),
  z.object({
    kind: z.literal('service'),
    subject: z.string(),
    scopes: z.array(z.string()),
  }),
])
export type Principal = z.infer<typeof Principal>
