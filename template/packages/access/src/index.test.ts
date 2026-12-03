import type { Principal } from '@minda/schemas'
import { describe, expect, it } from 'vitest'
import { checkAccess } from './index.ts'

const user: Principal = { kind: 'user', subject: 'auth0|123', scopes: ['read:farms'] }
const service: Principal = { kind: 'service', subject: 'svc@clients', scopes: [] }

describe('checkAccess', () => {
  it('lets anyone call public routes', () => {
    expect(checkAccess(undefined, { level: 'public' })).toEqual({ allowed: true })
  })

  it('requires a principal for everything else', () => {
    expect(checkAccess(undefined, { level: 'user' })).toEqual({
      allowed: false,
      reason: 'unauthenticated',
    })
  })

  it('keeps user and service routes apart', () => {
    expect(checkAccess(service, { level: 'user' })).toMatchObject({ reason: 'forbidden' })
    expect(checkAccess(user, { level: 'service' })).toMatchObject({ reason: 'forbidden' })
  })

  it('reports missing scopes', () => {
    expect(checkAccess(user, { level: 'user', scopes: ['read:farms'] })).toEqual({
      allowed: true,
    })
    expect(checkAccess(user, { level: 'user', scopes: ['write:farms'] })).toEqual({
      allowed: false,
      reason: 'forbidden',
      missingScopes: ['write:farms'],
    })
  })
})
