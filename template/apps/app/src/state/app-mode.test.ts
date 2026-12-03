import { describe, expect, it } from 'vitest'
import { detectAppMode, useAppMode } from './app-mode.ts'

const none = { search: '', isFramed: false, hasNativeBridge: false }

describe('detectAppMode', () => {
  it('honours an explicit mode parameter', () => {
    expect(detectAppMode({ ...none, search: '?mode=embedded' })).toBe('embedded')
    expect(detectAppMode({ ...none, search: '?mode=standalone', isFramed: true })).toBe(
      'standalone',
    )
  })

  it('treats an iframe or a native web view as embedded', () => {
    expect(detectAppMode({ ...none, isFramed: true })).toBe('embedded')
    expect(detectAppMode({ ...none, hasNativeBridge: true })).toBe('embedded')
  })

  it('leaves the stored mode alone when there is no signal', () => {
    expect(detectAppMode(none)).toBeUndefined()
    expect(detectAppMode({ ...none, search: '?mode=nonsense' })).toBeUndefined()
  })
})

describe('useAppMode', () => {
  it('defaults to standalone and remembers a change', () => {
    expect(useAppMode.getState().mode).toBe('standalone')
    useAppMode.getState().setMode('embedded')
    expect(useAppMode.getState().mode).toBe('embedded')
  })
})
