import { describe, expect, it } from 'vitest'
import { Instant, PlainDate, toPlainDate } from './dates.ts'

describe('toPlainDate', () => {
  it('uses the NZ calendar day, not the UTC one', () => {
    // 10:00 UTC on 1 March is 23:00 NZDT the same day; 12:00 UTC is already 2 March.
    expect(toPlainDate(Instant.parse('2026-03-01T10:00:00Z'))).toBe('2026-03-01')
    expect(toPlainDate(Instant.parse('2026-03-01T12:00:00Z'))).toBe('2026-03-02')
  })

  it('accepts another zone', () => {
    expect(toPlainDate(new Date('2026-03-01T12:00:00Z'), 'UTC')).toBe('2026-03-01')
  })
})

describe('date schemas', () => {
  it('keeps calendar dates and instants apart', () => {
    expect(PlainDate.safeParse('2026-03-01').success).toBe(true)
    expect(PlainDate.safeParse('2026-03-01T00:00:00Z').success).toBe(false)
    expect(Instant.safeParse('2026-03-01').success).toBe(false)
  })
})
