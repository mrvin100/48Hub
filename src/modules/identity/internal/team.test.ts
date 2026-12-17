import { describe, expect, it, vi } from 'vitest'
import { grantModerator, revokeModerator, type TeamDeps } from './team'
import type { HubActor } from './domain/actor'

vi.mock('./data/members', () => ({}))

const actor = (roles: string[]): HubActor => ({
  userId: 'admin-1',
  matricule: 'K48-ADM',
  name: 'Admin',
  batch: null,
  roles,
})

const member = {
  userId: 'member-1',
  matricule: 'K48-0001',
  name: 'Awa Diallo',
  status: 'ACTIVE',
}

const deps = (found: unknown = member): TeamDeps => ({
  findByMatricule: vi.fn(async () => found) as never,
  grant: vi.fn(async () => {}),
  revoke: vi.fn(async () => true),
})

describe('grantModerator', () => {
  it('lets a 48ID admin make a member a moderator', async () => {
    const d = deps()
    await expect(
      grantModerator(d, actor(['ADMIN']), 'k48-0001')
    ).resolves.toEqual({ userId: 'member-1', name: 'Awa Diallo' })
    expect(d.grant).toHaveBeenCalledWith('member-1', 'MODERATOR', 'admin-1')
  })

  it('refuses moderators and visitors', async () => {
    await expect(
      grantModerator(deps(), actor(['MODERATOR']), 'k48-0001')
    ).rejects.toMatchObject({ code: 'FORBIDDEN' })
    await expect(
      grantModerator(deps(), null, 'k48-0001')
    ).rejects.toMatchObject({ code: 'FORBIDDEN' })
  })

  it('needs a known, active member', async () => {
    await expect(
      grantModerator(deps(null), actor(['ADMIN']), 'k48-9999')
    ).rejects.toMatchObject({ fieldErrors: { matricule: ['unknown_member'] } })
    await expect(
      grantModerator(
        deps({ ...member, status: 'SUSPENDED' }),
        actor(['ADMIN']),
        'k48-0001'
      )
    ).rejects.toMatchObject({ fieldErrors: { matricule: ['inactive_member'] } })
  })
})

describe('revokeModerator', () => {
  it('takes the role away, for admins only', async () => {
    const d = deps()
    await revokeModerator(d, actor(['ADMIN']), 'member-1')
    expect(d.revoke).toHaveBeenCalledWith('member-1', 'MODERATOR')
    await expect(
      revokeModerator(deps(), actor(['STUDENT']), 'member-1')
    ).rejects.toMatchObject({ code: 'FORBIDDEN' })
  })
})
