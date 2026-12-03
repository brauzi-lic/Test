import { describe, expect, it, vi } from 'vitest'
import { appConfigFlagProvider, staticFlagProvider } from './providers.ts'
import { flags } from './registry.ts'
import { createFlagService, evaluateFlags } from './service.ts'

describe('evaluateFlags', () => {
  it('falls back to defaults and rejects wrong types', () => {
    expect(evaluateFlags(flags, {})).toEqual({ values: { 'example-banner': false }, invalid: [] })
    expect(evaluateFlags(flags, { 'example-banner': true, unknown: 1 }).values).toEqual({
      'example-banner': true,
    })
    expect(evaluateFlags(flags, { 'example-banner': 'yes' })).toEqual({
      values: { 'example-banner': false },
      invalid: ['example-banner'],
    })
  })
})

describe('createFlagService', () => {
  it('keeps defaults when the provider fails', async () => {
    const onError = vi.fn()
    const service = createFlagService({
      registry: flags,
      provider: { load: () => Promise.reject(new Error('agent down')) },
      onError,
    })
    expect(await service.getValues()).toEqual({ 'example-banner': false })
    expect(onError).toHaveBeenCalledOnce()
  })

  it('caches provider reads', async () => {
    const provider = staticFlagProvider({ 'example-banner': true })
    const load = vi.spyOn(provider, 'load')
    const service = createFlagService({ registry: flags, provider })
    await service.getValues()
    await service.getValues()
    expect(load).toHaveBeenCalledOnce()
  })
})

describe('appConfigFlagProvider', () => {
  it('maps an AppConfig feature-flag profile to values', async () => {
    const fetchMock = vi.fn<typeof fetch>(() =>
      Promise.resolve(Response.json({ 'example-banner': { enabled: true } })),
    )
    const provider = appConfigFlagProvider({
      application: 'minda',
      environment: 'dev',
      profile: 'flags',
      fetch: fetchMock,
    })
    expect(await provider.load()).toEqual({ 'example-banner': true })
    expect(fetchMock.mock.calls[0]?.[0]).toBe(
      'http://localhost:2772/applications/minda/environments/dev/configurations/flags',
    )
  })
})
