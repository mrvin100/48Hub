import { createHash } from 'node:crypto'
import { describe, expect, it } from 'vitest'
import {
  authorizationUrl,
  codeChallenge,
  decodePendingSignIn,
  encodePendingSignIn,
  endSessionUrl,
  newPendingSignIn,
  safeNext,
} from './oidc'

const settings = {
  clientId: '48hub',
  authorizeUrl: 'https://id.k48.test/oauth2/authorize',
  endSessionUrl: 'https://id.k48.test/connect/logout',
}

describe('OpenID Connect sign-in helpers', () => {
  it('starts each sign-in with fresh random values', () => {
    const first = newPendingSignIn('/universe', 'fr')
    const second = newPendingSignIn('/universe', 'fr')

    expect(first.state).not.toBe(second.state)
    expect(first.codeVerifier).toMatch(/^[A-Za-z0-9_-]{43}$/)
    expect(first).toMatchObject({ next: '/universe', locale: 'fr' })
  })

  it('computes the S256 challenge of the verifier', () => {
    const expected = createHash('sha256').update('verifier').digest('base64url')
    expect(codeChallenge('verifier')).toBe(expected)
  })

  it('asks 48ID for a code with PKCE, state, nonce and the page language', () => {
    const pending = newPendingSignIn('/me', 'fr')
    const url = new URL(
      authorizationUrl(settings, {
        redirectUri: 'https://hub.k48.test/api/auth/callback',
        pending,
      })
    )

    expect(url.origin + url.pathname).toBe(settings.authorizeUrl)
    expect(Object.fromEntries(url.searchParams)).toEqual({
      response_type: 'code',
      client_id: '48hub',
      redirect_uri: 'https://hub.k48.test/api/auth/callback',
      scope: 'openid profile email',
      state: pending.state,
      nonce: pending.nonce,
      code_challenge: codeChallenge(pending.codeVerifier),
      code_challenge_method: 'S256',
      ui_locales: 'fr',
    })
  })

  it('builds the 48ID sign-out page that returns to 48hub', () => {
    const url = new URL(
      endSessionUrl(settings, {
        idToken: 'id',
        postLogoutRedirectUri: 'https://hub.k48.test/',
      })
    )
    expect(url.searchParams.get('id_token_hint')).toBe('id')
    expect(url.searchParams.get('post_logout_redirect_uri')).toBe(
      'https://hub.k48.test/'
    )
  })

  it('keeps only local paths to return to', () => {
    expect(safeNext('/alumni/ada')).toBe('/alumni/ada')
    expect(safeNext('//evil.example')).toBe('/me')
    expect(safeNext('/\\evil.example')).toBe('/me')
    expect(safeNext('https://evil.example')).toBe('/me')
    expect(safeNext(null)).toBe('/me')
  })

  it('round-trips the pending sign-in and rejects a damaged cookie', () => {
    const pending = newPendingSignIn('/me', 'en')
    expect(decodePendingSignIn(encodePendingSignIn(pending))).toEqual(pending)
    expect(decodePendingSignIn('not-base64-json')).toBeNull()
    expect(decodePendingSignIn(undefined)).toBeNull()
    const tampered = Buffer.from(
      JSON.stringify({ ...pending, next: 'https://evil.example' })
    ).toString('base64url')
    expect(decodePendingSignIn(tampered)?.next).toBe('/me')
  })

  it('remembers a sign-in started in the 48ID window', () => {
    const popup = newPendingSignIn('/me', 'fr', true)
    expect(decodePendingSignIn(encodePendingSignIn(popup))?.popup).toBe(true)
    const tab = newPendingSignIn('/me', 'fr')
    expect(decodePendingSignIn(encodePendingSignIn(tab))?.popup).toBeUndefined()
    const forged = Buffer.from(
      JSON.stringify({ ...tab, popup: 'yes' })
    ).toString('base64url')
    expect(decodePendingSignIn(forged)?.popup).toBeUndefined()
  })
})
