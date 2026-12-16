import { beforeEach, describe, expect, it, vi } from 'vitest'
import type { FortyEightIdClient, LoginResult } from './fortyeight-id/client'
import type { TokenCheck } from './tokens'
import * as members from './data/members'
import {
  actorFromToken,
  signInWithPassword,
  syncStaleMembers,
} from './services'

vi.mock('./data/members', () => ({
  upsertMemberOnSignIn: vi.fn(),
  hubRolesOf: vi.fn(),
  staleMembers: vi.fn(),
  updateMemberFromSync: vi.fn(),
}))

const login: LoginResult = {
  accessToken: 'access',
  refreshToken: 'refresh',
  expiresIn: 900,
  requiresPasswordChange: false,
  user: {
    id: 'u-1',
    matricule: 'K48-B1-12',
    name: 'Ada Ndiaye',
    email: null,
    roles: ['STUDENT'],
    batch: 'B1',
    specialization: null,
    status: 'ACTIVE',
  },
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
    login: vi.fn(async () => login),
    refresh: vi.fn(),
    logout: vi.fn(async () => undefined),
    identity: vi.fn(),
    status: vi.fn(),
    ...overrides,
  } satisfies FortyEightIdClient
}

beforeEach(() => vi.clearAllMocks())

describe('signInWithPassword', () => {
  it('verifies the token, saves the member and returns the tokens', async () => {
    const saveMember = vi.fn(async () => undefined)
    const outcome = await signInWithPassword(
      { client: client(), verify: async () => validCheck, saveMember },
      { matricule: 'K48-B1-12', password: 'pw' }
    )

    expect(outcome).toMatchObject({
      kind: 'signed-in',
      member: { userId: 'u-1' },
    })
    expect(saveMember).toHaveBeenCalledWith(
      expect.objectContaining({ userId: 'u-1', roles: ['STUDENT'] })
    )
  })

  it('opens no session when 48ID asks for a password change', async () => {
    const fortyEightId = client({
      login: vi.fn(async () => ({ ...login, requiresPasswordChange: true })),
    })
    const saveMember = vi.fn()

    const outcome = await signInWithPassword(
      { client: fortyEightId, verify: async () => validCheck, saveMember },
      { matricule: 'K48-B1-12', password: 'pw' }
    )

    expect(outcome).toEqual({ kind: 'password-change-required' })
    expect(fortyEightId.logout).toHaveBeenCalledWith('refresh')
    expect(saveMember).not.toHaveBeenCalled()
  })

  it('refuses a token that does not verify', async () => {
    await expect(
      signInWithPassword(
        {
          client: client(),
          verify: async () => ({ valid: false, reason: 'invalid' }),
          saveMember: vi.fn(),
        },
        { matricule: 'K48-B1-12', password: 'pw' }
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
