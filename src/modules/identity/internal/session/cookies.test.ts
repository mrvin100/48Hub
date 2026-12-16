import { describe, expect, it, vi } from 'vitest'
import {
  clearSessionCookies,
  cookieNames,
  readSessionCookies,
  writeSessionCookies,
} from './cookies'

const tokens = { accessToken: 'a', refreshToken: 'r', expiresIn: 900 }

describe('session cookies', () => {
  it('uses the __Host- prefix only with secure cookies', () => {
    expect(cookieNames(true).access).toBe('__Host-48hub-access')
    expect(cookieNames(false).access).toBe('48hub-access')
  })

  it('writes httpOnly cookies that live as long as each token', () => {
    const store = { set: vi.fn(), delete: vi.fn() }

    writeSessionCookies(store, tokens, true)

    expect(store.set).toHaveBeenCalledWith(
      '__Host-48hub-access',
      'a',
      expect.objectContaining({
        httpOnly: true,
        secure: true,
        path: '/',
        maxAge: 900,
      })
    )
    expect(store.set).toHaveBeenCalledWith(
      '__Host-48hub-refresh',
      'r',
      expect.objectContaining({ maxAge: 7 * 24 * 60 * 60 })
    )
  })

  it('reads and clears both cookies', () => {
    const values: Record<string, string> = {
      '48hub-access': 'a',
      '48hub-refresh': 'r',
    }
    const reader = { get: (name: string) => ({ value: values[name] }) }
    expect(readSessionCookies(reader, false)).toEqual({
      accessToken: 'a',
      refreshToken: 'r',
    })

    const store = { set: vi.fn(), delete: vi.fn() }
    clearSessionCookies(store, false)
    expect(store.delete).toHaveBeenCalledWith('48hub-access')
    expect(store.delete).toHaveBeenCalledWith('48hub-refresh')
  })
})
