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

const loginBody = {
  access_token: 'access',
  refresh_token: 'refresh',
  token_type: 'Bearer',
  expires_in: 900,
  requires_password_change: false,
  user: {
    id: 'u-1',
    matricule: 'K48-B1-12',
    name: 'Ada Ndiaye',
    email: 'ada@example.test',
    roles: ['STUDENT'],
    batch: 'B1',
    specialization: '',
    status: 'ACTIVE',
  },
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
  it('posts the credentials to 48ID and maps the answer', async () => {
    const fetch = respond(200, loginBody)
    const client = createFortyEightIdClient({ apiUrl: API, fetch })

    const result = await client.login('K48-B1-12', 'pw')

    expect(fetch).toHaveBeenCalledWith(
      `${API}/auth/login`,
      expect.objectContaining({
        method: 'POST',
        body: JSON.stringify({ matricule: 'K48-B1-12', password: 'pw' }),
      })
    )
    expect(result).toMatchObject({
      accessToken: 'access',
      refreshToken: 'refresh',
      expiresIn: 900,
      requiresPasswordChange: false,
      user: { id: 'u-1', specialization: null, batch: 'B1' },
    })
  })

  it.each([
    [401, { code: 'INVALID_CREDENTIALS' }, 'INVALID_CREDENTIALS'],
    [401, { code: 'ACCOUNT_SUSPENDED' }, 'ACCOUNT_SUSPENDED'],
    [401, { code: 'ACCOUNT_LOCKED' }, 'ACCOUNT_LOCKED'],
    [400, { detail: 'Validation failed' }, 'INVALID_CREDENTIALS'],
    [429, undefined, 'RATE_LIMITED'],
    [503, undefined, 'IDENTITY_UNAVAILABLE'],
  ])('turns a %i login answer into %s', async (status, body, expected) => {
    const client = createFortyEightIdClient({
      apiUrl: API,
      fetch: respond(status, body),
    })
    expect(await codeOf(client.login('K48-B1-12', 'pw'))).toBe(expected)
  })

  it('reports 48ID as unavailable when the network fails', async () => {
    const client = createFortyEightIdClient({
      apiUrl: API,
      fetch: vi.fn(async () => {
        throw new TypeError('fetch failed')
      }),
    })
    expect(await codeOf(client.login('K48-B1-12', 'pw'))).toBe(
      'IDENTITY_UNAVAILABLE'
    )
  })

  it('ends the session when the refresh token is refused', async () => {
    const client = createFortyEightIdClient({
      apiUrl: API,
      fetch: respond(401, { code: 'REFRESH_TOKEN_INVALID' }),
    })
    expect(await codeOf(client.refresh('old'))).toBe('SESSION_EXPIRED')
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
