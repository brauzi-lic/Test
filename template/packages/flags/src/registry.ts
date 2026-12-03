export type FlagDefinition =
  | { type: 'boolean'; description: string; default: boolean }
  | { type: 'string'; description: string; default: string }
  | { type: 'number'; description: string; default: number }

type ValueOf<D extends FlagDefinition> = D extends { type: 'boolean' }
  ? boolean
  : D extends { type: 'string' }
    ? string
    : number

export type FlagRegistry = Record<string, FlagDefinition>
export type FlagValuesOf<R extends FlagRegistry> = { [K in keyof R]: ValueOf<R[K]> }

/**
 * Every flag the code reads, with its default. The default is what ships when the flag
 * source is unreachable, so it must always be the safe value. Deleting a flag here makes
 * every remaining read a type error, so no dead checks are left behind.
 */
export const flags = {
  'example-banner': {
    type: 'boolean',
    description: 'Shows an example banner on the home page. Delete once real flags exist.',
    default: false,
  },
} satisfies FlagRegistry

export type Flags = typeof flags
export type FlagKey = keyof Flags
export type FlagValues = FlagValuesOf<Flags>
