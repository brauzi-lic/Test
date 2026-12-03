import { z } from 'zod'

export const NZ_TIME_ZONE = 'Pacific/Auckland'

/**
 * A calendar date with no time or zone, e.g. the day a paddock was grazed.
 * Stored as Postgres `date`. Never derive one by truncating a UTC timestamp: for half
 * of each NZ day the UTC date is the day before. Use `toPlainDate` instead.
 */
export const PlainDate = z.iso.date().brand<'PlainDate'>()
export type PlainDate = z.infer<typeof PlainDate>

/** A moment in time as ISO 8601 UTC (`...Z`), e.g. when a record was saved. Postgres `timestamptz`. */
export const Instant = z.iso.datetime().brand<'Instant'>()
export type Instant = z.infer<typeof Instant>

export function instantNow(): Instant {
  return new Date().toISOString() as Instant
}

const formatters = new Map<string, Intl.DateTimeFormat>()

/** The calendar date an instant falls on in a time zone (NZ unless stated). */
export function toPlainDate(instant: Instant | Date, timeZone: string = NZ_TIME_ZONE): PlainDate {
  let formatter = formatters.get(timeZone)
  if (!formatter) {
    // en-CA formats dates as YYYY-MM-DD.
    formatter = new Intl.DateTimeFormat('en-CA', {
      timeZone,
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
    })
    formatters.set(timeZone, formatter)
  }
  return PlainDate.parse(formatter.format(instant instanceof Date ? instant : new Date(instant)))
}
