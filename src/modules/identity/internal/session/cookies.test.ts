import { describe, expect, it, vi } from 'vitest'
import {
  clearSessionCookies,
  cookieNames,
  readSessionCookies,
  takePendingSignIn,
  writePendingSignIn,
  writeSessionCookies,
} from './cookies'

const tokens = {
  accessToken: 'a',
  refreshToken: 'r',
  expiresIn: 900,
  idToken: 'i',
}

describe('session cookies', () => {
  it('uses the __Host- prefix only with secure cookies', () => {
    expect(cookieNames(true).access).toBe('__Host-48hub-access')
    expect(cookieNames(false).access).toBe('48hub-access')
  })

  it('writes httpOnly cookies that live as long as each token', () => {
    const store = { set: vi.fn() }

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
    expect(store.set).toHaveBeenCalledWith(
      '__Host-48hub-id',
      'i',
      expect.objectContaining({ httpOnly: true, maxAge: 7 * 24 * 60 * 60 })
    )
  })

  it('keeps the pending sign-in for ten minutes and reads it once', () => {
    const store = { set: vi.fn() }
    writePendingSignIn(store, 'pending', true)
    expect(store.set).toHaveBeenCalledWith(
      '__Host-48hub-sign-in',
      'pending',
      expect.objectContaining({ httpOnly: true, maxAge: 600, path: '/' })
    )

    const reader = {
      get: vi.fn(() => ({ value: 'pending' })),
      set: vi.fn(),
    }
    expect(takePendingSignIn(reader, false)).toBe('pending')
    expect(reader.set).toHaveBeenCalledWith(
      '48hub-sign-in',
      '',
      expect.objectContaining({ maxAge: 0 })
    )
  })

  it('reads and clears the session cookies', () => {
    const values: Record<string, string> = {
      '48hub-access': 'a',
      '48hub-refresh': 'r',
      '48hub-id': 'i',
    }
    const reader = { get: (name: string) => ({ value: values[name] }) }
    expect(readSessionCookies(reader, false)).toEqual({
      accessToken: 'a',
      refreshToken: 'r',
      idToken: 'i',
    })

    const store = { set: vi.fn() }
    clearSessionCookies(store, true)
    for (const name of ['access', 'refresh', 'id']) {
      // Secure and Path=/ are required for the browser to drop a __Host- cookie.
      expect(store.set).toHaveBeenCalledWith(
        `__Host-48hub-${name}`,
        '',
        expect.objectContaining({ secure: true, path: '/', maxAge: 0 })
      )
    }
  })
})
