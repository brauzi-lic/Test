import type { DependencyCheck } from '@minda/schemas'
import { describe, expect, it } from 'vitest'
import { summariseHealth } from './health.ts'

const check = (name: string, status: DependencyCheck['status']): DependencyCheck => ({
  name,
  status,
  latencyMs: 1,
})
const critical = new Set(['database'])

describe('summariseHealth', () => {
  it('is ok when everything is up', () => {
    expect(summariseHealth([check('database', 'ok'), check('fdp', 'ok')], critical)).toBe('ok')
  })

  it('is degraded when a non-critical dependency is down', () => {
    expect(summariseHealth([check('database', 'ok'), check('fdp', 'down')], critical)).toBe(
      'degraded',
    )
  })

  it('is down when a critical dependency is down', () => {
    expect(summariseHealth([check('database', 'down'), check('fdp', 'ok')], critical)).toBe('down')
  })
})
