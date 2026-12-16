import { describe, expect, it, vi } from 'vitest'
import { defaultVisibility, type ProfileRecord } from './domain/profile'
import {
  getEditableProfile,
  getPublicProfile,
  saveOwnProfile,
} from './services'

vi.mock('@/modules/identity', () => ({ getMemberIdentity: vi.fn() }))
vi.mock('./data/profiles', () => ({}))

const USER = '00000000-0000-4000-8000-000000000001'

const record: ProfileRecord = {
  userId: USER,
  handle: 'awa-dev',
  headline: 'Backend developer',
  bio: null,
  city: null,
  country: null,
  availability: null,
  openTo: [],
  links: {},
  skills: [],
  visibility: { ...defaultVisibility(), headline: 'public' },
  updatedAt: new Date('2026-12-16T00:00:00Z'),
}

const identity = (active: boolean) => ({
  userId: USER,
  matricule: 'K48-B1-1',
  name: 'Awa Ndiaye',
  batch: 'B1',
  specialization: null,
  active,
})

describe('getEditableProfile', () => {
  it('starts empty and private, with the matricule as handle', async () => {
    const result = await getEditableProfile(
      { findByUser: async () => null },
      { userId: USER, matricule: 'K48-B1-1' }
    )
    expect(result.exists).toBe(false)
    expect(result.profile.handle).toBe('k48-b1-1')
    expect(result.profile.visibility).toEqual(defaultVisibility())
  })

  it('returns the saved profile', async () => {
    const result = await getEditableProfile(
      { findByUser: async () => record },
      { userId: USER, matricule: 'K48-B1-1' }
    )
    expect(result.exists).toBe(true)
    expect(result.profile.handle).toBe('awa-dev')
    expect(result.profile).not.toHaveProperty('userId')
  })
})

describe('saveOwnProfile', () => {
  const data = {
    handle: 'awa-dev',
    headline: null,
    bio: null,
    city: null,
    country: null,
    availability: null,
    openTo: [],
    skills: [],
    links: {},
    visibility: defaultVisibility(),
  }

  it('saves when the handle is free', async () => {
    const save = vi.fn(async () => {})
    const result = await saveOwnProfile(
      { isHandleTaken: async () => false, save },
      { userId: USER },
      data
    )
    expect(result).toEqual({ handle: 'awa-dev' })
    expect(save).toHaveBeenCalledWith(USER, data)
  })

  it('refuses a handle another alumni uses', async () => {
    const save = vi.fn(async () => {})
    await expect(
      saveOwnProfile(
        { isHandleTaken: async () => true, save },
        { userId: USER },
        data
      )
    ).rejects.toMatchObject({
      code: 'CONFLICT',
      fieldErrors: { handle: ['handle_taken'] },
    })
    expect(save).not.toHaveBeenCalled()
  })
})

describe('getPublicProfile', () => {
  it('returns the public view of an active alumni', async () => {
    const profile = await getPublicProfile(
      {
        findByHandle: async () => record,
        identity: async () => identity(true),
      },
      'AWA-DEV'
    )
    expect(profile).toMatchObject({
      name: 'Awa Ndiaye',
      headline: 'Backend developer',
      verified: true,
    })
  })

  it('hides alumni who are not active in 48ID', async () => {
    const profile = await getPublicProfile(
      {
        findByHandle: async () => record,
        identity: async () => identity(false),
      },
      'awa-dev'
    )
    expect(profile).toBeNull()
  })

  it('does not query the database for an invalid handle', async () => {
    const findByHandle = vi.fn(async () => record)
    const profile = await getPublicProfile(
      { findByHandle, identity: async () => identity(true) },
      '../etc'
    )
    expect(profile).toBeNull()
    expect(findByHandle).not.toHaveBeenCalled()
  })
})
