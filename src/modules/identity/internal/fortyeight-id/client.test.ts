import { describe, expect, it, vi } from 'vitest'
import { AppError } from '@/platform/actions'
import { createFortyEightIdClient } from './client'

const API = 'https://id.k48.test/api/v1'

function respond(status: number, body?: unknown) {
  return vi.fn(
    async () =>
      new Response(body === undefined ? '' : JSON.stringify(body), { status })
  )
}

const OIDC = {
  clientId: '48hub',
  clientSecret: 's3cret',
  tokenUrl: 'https://id.k48.test/oauth2/token',
  revokeUrl: 'https://id.k48.test/oauth2/revoke',
}

const tokenBody = {
  access_token: 'access',
  refresh_token: 'refresh',
  id_token: 'id',
  token_type: 'Bearer',
  expires_in: 899,
}

async function codeOf(promise: Promise<unknown>) {
  try {
    await promise
  } catch (error) {
    return error instanceof AppError ? error.code : 'not-an-app-error'
  }
  return 'no-error'
}

describe('createFortyEightIdClient', () => {
  it('trades the code for tokens with the client secret and PKCE verifier', async () => {
    const fetch = respond(200, tokenBody)
    const client = createFortyEightIdClient({ apiUrl: API, oidc: OIDC, fetch })

    const result = await client.exchangeCode({
      code: 'the-code',
      codeVerifier: 'the-verifier',
      redirectUri: 'https://hub.k48.test/api/auth/callback',
    })

    const [url, init] = fetch.mock.calls[0] as unknown as [string, RequestInit]
    expect(url).toBe(OIDC.tokenUrl)
    expect(new Headers(init.headers).get('Authorization')).toBe(
      `Basic ${Buffer.from('48hub:s3cret').toString('base64')}`
    )
    expect(Object.fromEntries(new URLSearchParams(String(init.body)))).toEqual({
      grant_type: 'authorization_code',
      code: 'the-code',
      code_verifier: 'the-verifier',
      redirect_uri: 'https://hub.k48.test/api/auth/callback',
    })
    expect(result).toEqual({
      accessToken: 'access',
      refreshToken: 'refresh',
      expiresIn: 899,
      idToken: 'id',
    })
  })

  it.each([
    [400, { error: 'invalid_grant' }, 'SIGN_IN_EXPIRED'],
    [401, { error: 'invalid_client' }, 'IDENTITY_UNAVAILABLE'],
    [503, undefined, 'IDENTITY_UNAVAILABLE'],
  ])('turns a %i code answer into %s', async (status, body, expected) => {
    const client = createFortyEightIdClient({
      apiUrl: API,
      oidc: OIDC,
      fetch: respond(status, body),
    })
    const exchange = client.exchangeCode({
      code: 'c',
      codeVerifier: 'v',
      redirectUri: 'https://hub.k48.test/api/auth/callback',
    })
    expect(await codeOf(exchange)).toBe(expected)
  })

  it('reports 48ID as unavailable when the network fails', async () => {
    const client = createFortyEightIdClient({
      apiUrl: API,
      oidc: OIDC,
      fetch: vi.fn(async () => {
        throw new TypeError('fetch failed')
      }),
    })
    expect(await codeOf(client.refresh('r'))).toBe('IDENTITY_UNAVAILABLE')
  })

  it('refuses to sign in when the client is not configured', async () => {
    const client = createFortyEightIdClient({
      apiUrl: API,
      fetch: respond(200),
    })
    expect(await codeOf(client.refresh('r'))).toBe('IDENTITY_UNAVAILABLE')
  })

  it('ends the session when the refresh token is refused', async () => {
    const client = createFortyEightIdClient({
      apiUrl: API,
      oidc: OIDC,
      fetch: respond(400, { error: 'invalid_grant' }),
    })
    expect(await codeOf(client.refresh('old'))).toBe('SESSION_EXPIRED')
  })

  it('revokes the refresh token at sign-out', async () => {
    const fetch = respond(200)
    const client = createFortyEightIdClient({ apiUrl: API, oidc: OIDC, fetch })

    await client.revoke('refresh')

    const [url, init] = fetch.mock.calls[0] as unknown as [string, RequestInit]
    expect(url).toBe(OIDC.revokeUrl)
    expect(String(init.body)).toBe(
      'token=refresh&token_type_hint=refresh_token'
    )
  })

  it('sends the API key for identity lookups', async () => {
    const fetch = respond(200, {
      id: 'u-1',
      matricule: 'K48-B1-12',
      name: 'Ada Ndiaye',
      batch: 'B1',
    })
    const client = createFortyEightIdClient({
      apiUrl: API,
      apiKey: 'test-key',
      fetch,
    })

    await client.identity('u-1')

    const [, init] = fetch.mock.calls[0] as unknown as [string, RequestInit]
    expect(new Headers(init.headers).get('X-API-Key')).toBe('test-key')
  })

  it('refuses identity lookups without an API key', async () => {
    const client = createFortyEightIdClient({
      apiUrl: API,
      fetch: respond(200),
    })
    expect(await codeOf(client.identity('u-1'))).toBe('IDENTITY_UNAVAILABLE')
  })

  it('returns null for a matricule that 48ID does not know', async () => {
    const client = createFortyEightIdClient({
      apiUrl: API,
      apiKey: 'test-key',
      fetch: respond(200, { exists: false, status: null }),
    })
    await expect(client.status('K48-B9-99')).resolves.toBeNull()
  })
})
