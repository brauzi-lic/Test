import { describe, expect, it } from 'vitest'
import { contract } from './index.ts'
import type { RouteMeta } from './index.ts'
import { listRoutes } from './traverse.ts'

const routes = listRoutes(contract)

describe('contract rules', () => {
  it('declares an output schema on every route, so drift checks and clients cover it', () => {
    const missing = routes.filter((r) => !r.procedure['~orpc'].outputSchema).map((r) => r.key)
    expect(missing).toEqual([])
  })

  it('serves every route under its version prefix', () => {
    for (const { key, procedure } of routes) {
      const version = key.split('.')[0]
      expect(procedure['~orpc'].route.path, key).toMatch(new RegExp(`^/${version}/`))
      expect(procedure['~orpc'].route.method, key).toBeDefined()
    }
  })

  it('pins who can call each route', () => {
    // Changing a route's access level must change this list, so it shows up in review.
    const access = Object.fromEntries(
      routes.map((r) => [r.key, (r.procedure['~orpc'].meta as RouteMeta).access]),
    )
    expect(access).toEqual({
      'v1.session.me': 'user',
      'v1.system.flags': 'public',
      'v1.system.health': 'public',
    })
  })
})
