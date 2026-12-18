import { describe, expect, it } from 'vitest'
import { isSignInMessage } from './sign-in-with-48id'

describe('messages from the 48ID sign-in window', () => {
  it('accepts a message with a local path', () => {
    expect(
      isSignInMessage({ type: '48hub-sign-in', ok: true, to: '/fr/me' })
    ).toBe(true)
  })

  it('refuses another site, another kind of message or no path', () => {
    expect(
      isSignInMessage({ type: '48hub-sign-in', ok: true, to: '//evil.example' })
    ).toBe(false)
    expect(
      isSignInMessage({
        type: '48hub-sign-in',
        ok: true,
        to: 'https://evil.example',
      })
    ).toBe(false)
    expect(
      isSignInMessage({
        type: '48hub-sign-in',
        ok: true,
        to: '/\\evil.example',
      })
    ).toBe(false)
    expect(isSignInMessage({ type: 'other', ok: true, to: '/me' })).toBe(false)
    expect(isSignInMessage(null)).toBe(false)
  })
})
