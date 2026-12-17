import { beforeEach, describe, expect, it, vi } from 'vitest'
import type { FortyEightIdClient, TokenPair } from './fortyeight-id/client'
import type { TokenCheck } from './tokens'
import * as members from './data/members'
import { actorFromToken, completeSignIn, syncStaleMembers } from './services'

vi.mock('./data/members', () => ({
  upsertMemberOnSignIn: vi.fn(),
  hubRolesOf: vi.fn(),
  staleMembers: vi.fn(),
  updateMemberFromSync: vi.fn(),
}))

const tokens: TokenPair = {
  accessToken: 'access',
  refreshToken: 'refresh',
  expiresIn: 900,
  idToken: 'id',
}

const idClaims = {
  userId: 'u-1',
  matricule: 'K48-B1-12',
  name: 'Ada Ndiaye',
  email: 'ada@k48.io',
  batch: 'B1',
  specialization: 'Web',
}

const validCheck: TokenCheck = {
  valid: true,
  claims: {
    userId: 'u-1',
    matricule: 'K48-B1-12',
    name: 'Ada Ndiaye',
    batch: 'B1',
    roles: ['STUDENT'],
    expiresAt: 0,
  },
}

function client(overrides: Partial<FortyEightIdClient> = {}) {
  return {
    exchangeCode: vi.fn(async () => tokens),
    refresh: vi.fn(),
    revoke: vi.fn(async () => undefined),
    identity: vi.fn(),
    status: vi.fn(),
    ...overrides,
  } satisfies FortyEightIdClient
}

beforeEach(() => vi.clearAllMocks())

const callback = {
  code: 'code',
  codeVerifier: 'verifier',
  redirectUri: 'https://hub.k48.test/api/auth/callback',
  nonce: 'nonce',
}

describe('completeSignIn', () => {
  it('checks both tokens, saves the member and returns the tokens', async () => {
    const saveMember = vi.fn(async () => undefined)
    const verifyIdToken = vi.fn(async () => idClaims)

    const outcome = await completeSignIn(
      {
        client: client(),
        verify: async () => validCheck,
        verifyIdToken,
        saveMember,
      },
      callback
    )

    expect(verifyIdToken).toHaveBeenCalledWith('id', 'nonce')
    expect(outcome).toMatchObject({ tokens, member: { userId: 'u-1' } })
    expect(saveMember).toHaveBeenCalledWith({
      userId: 'u-1',
      matricule: 'K48-B1-12',
      name: 'Ada Ndiaye',
      email: 'ada@k48.io',
      batch: 'B1',
      specialization: 'Web',
      status: 'ACTIVE',
      roles: ['STUDENT'],
    })
  })

  it('refuses an ID token that does not answer this sign-in', async () => {
    const fortyEightId = client()
    const saveMember = vi.fn()

    await expect(
      completeSignIn(
        {
          client: fortyEightId,
          verify: async () => validCheck,
          verifyIdToken: async () => null,
          saveMember,
        },
        callback
      )
    ).rejects.toMatchObject({ code: 'IDENTITY_UNAVAILABLE' })
    expect(fortyEightId.revoke).toHaveBeenCalledWith('refresh')
    expect(saveMember).not.toHaveBeenCalled()
  })

  it('refuses tokens issued for two different people', async () => {
    await expect(
      completeSignIn(
        {
          client: client(),
          verify: async () => validCheck,
          verifyIdToken: async () => ({ ...idClaims, userId: 'u-2' }),
          saveMember: vi.fn(),
        },
        callback
      )
    ).rejects.toMatchObject({ code: 'IDENTITY_UNAVAILABLE' })
  })

  it('refuses an access token that does not verify', async () => {
    await expect(
      completeSignIn(
        {
          client: client(),
          verify: async () => ({ valid: false, reason: 'invalid' }),
          verifyIdToken: async () => idClaims,
          saveMember: vi.fn(),
        },
        callback
      )
    ).rejects.toMatchObject({ code: 'IDENTITY_UNAVAILABLE' })
  })
})

describe('actorFromToken', () => {
  it('adds the 48hub roles to the 48ID roles', async () => {
    const actor = await actorFromToken('t', {
      verify: async () => validCheck,
      hubRoles: async () => ['MODERATOR'],
    })
    expect(actor?.roles).toEqual(['STUDENT', 'MODERATOR'])
  })

  it('keeps the 48ID identity when 48hub roles cannot be read', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => undefined)
    const actor = await actorFromToken('t', {
      verify: async () => validCheck,
      hubRoles: async () => {
        throw new Error('database down')
      },
    })
    expect(actor).toMatchObject({ userId: 'u-1', roles: ['STUDENT'] })
  })

  it('returns no actor for an invalid token', async () => {
    await expect(
      actorFromToken('t', {
        verify: async () => ({ valid: false, reason: 'expired' }),
        hubRoles: async () => [],
      })
    ).resolves.toBeNull()
  })
})

describe('syncStaleMembers', () => {
  it('refreshes active members and marks missing or suspended ones', async () => {
    vi.mocked(members.staleMembers).mockResolvedValue([
      { userId: 'u-1', matricule: 'K48-B1-12' },
      { userId: 'u-2', matricule: 'K48-B1-13' },
      { userId: 'u-3', matricule: 'K48-B1-14' },
    ])
    const fortyEightId = client({
      status: vi.fn(async (matricule: string) =>
        matricule === 'K48-B1-12'
          ? 'ACTIVE'
          : matricule === 'K48-B1-13'
            ? 'SUSPENDED'
            : null
      ),
      identity: vi.fn(async () => ({
        id: 'u-1',
        matricule: 'K48-B1-12',
        name: 'Ada N.',
        batch: 'B1',
        specialization: null,
      })),
    })

    const report = await syncStaleMembers(fortyEightId, {
      olderThan: new Date(),
      limit: 10,
    })

    expect(report).toEqual({ checked: 3, updated: 1, suspended: 2, failed: 0 })
    expect(members.updateMemberFromSync).toHaveBeenCalledWith(
      'u-1',
      expect.objectContaining({ status: 'ACTIVE', name: 'Ada N.' })
    )
    expect(members.updateMemberFromSync).toHaveBeenCalledWith('u-2', {
      status: 'SUSPENDED',
    })
  })
})
