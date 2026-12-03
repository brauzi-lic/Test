import { describe, expect, it } from 'vitest'
import { Id, newId } from './ids.ts'

describe('newId', () => {
  it('creates valid, time-ordered UUIDv7 ids', () => {
    const first = newId()
    const second = newId()
    expect(Id.safeParse(first).success).toBe(true)
    expect(first < second).toBe(true)
  })
})
