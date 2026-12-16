import { describe, expect, it, vi } from 'vitest'
import type { PublicProfile } from '@/modules/profiles'
import { toEntry } from './domain/entry'
import {
  discoveryEventHandlers,
  rebuildIndex,
  reprojectMember,
} from './services'

vi.mock('@/modules/profiles', () => ({
  PROFILE_EVENTS: { PROFILE_CHANGED: 'profile.changed' },
  findPublicProfileByUser: vi.fn(),
  listProfileUserIds: vi.fn(),
}))
vi.mock('@/modules/identity', () => ({
  IDENTITY_EVENTS: { MEMBER_CHANGED: 'member.changed' },
}))
vi.mock('@/modules/showcase', () => ({
  SHOWCASE_EVENTS: { SHOWCASE_CHANGED: 'showcase.changed' },
  findPublicShowcase: vi.fn(),
}))
vi.mock('@/modules/moderation', () => ({
  MODERATION_EVENTS: {
    PROFILE_HIDDEN: 'profile.hidden',
    PROFILE_RESTORED: 'profile.restored',
  },
}))
vi.mock('./data/entries', () => ({}))

const USER = '00000000-0000-4000-8000-000000000001'

const profile: PublicProfile = {
  handle: 'awa-dev',
  matricule: 'K48-B1-1',
  name: 'Awa Ndiaye',
  batch: 'B1',
  specialization: 'Génie logiciel',
  verified: true,
  headline: 'Backend developer',
  location: { city: 'Yaoundé', country: 'Cameroun' },
  availability: 'open',
  skills: [{ slug: 'nodejs', label: 'Node.js' }],
  updatedAt: new Date('2026-12-16T00:00:00Z'),
}

describe('toEntry', () => {
  it('copies public fields and folds the search text', () => {
    const entry = toEntry(USER, profile)
    expect(entry).toMatchObject({
      handle: 'awa-dev',
      available: true,
      skills: ['Node.js'],
      skillSlugs: ['nodejs'],
      openTo: [],
    })
    expect(entry.searchText).toContain('genie logiciel')
    expect(entry.searchText).toContain('yaounde')
  })

  it('adds the titles and languages of public work', () => {
    const entry = toEntry(USER, profile, [
      {
        source: 'github',
        url: 'https://github.com/k48/site',
        title: 'k48/site',
        description: null,
        language: 'Rust',
        stars: 0,
        topics: [],
        homepage: null,
        pushedAt: null,
        archived: false,
      },
    ])
    expect(entry.projects).toEqual(['k48/site'])
    expect(entry.searchText).toContain('rust')
  })

  it('leaves out blocks that are not public', () => {
    const entry = toEntry(USER, {
      ...profile,
      headline: undefined,
      location: undefined,
      availability: undefined,
      skills: undefined,
    })
    expect(entry).toMatchObject({
      headline: null,
      city: null,
      country: null,
      available: false,
      skills: [],
    })
    expect(entry.searchText).not.toContain('backend')
  })
})

describe('reprojectMember', () => {
  it('indexes an alumni with a public profile', async () => {
    const upsert = vi.fn(async () => {})
    const remove = vi.fn(async () => {})
    const outcome = await reprojectMember(
      {
        findProfile: async () => profile,
        findShowcase: async () => [],
        upsert,
        remove,
      },
      USER
    )
    expect(outcome).toBe('indexed')
    expect(upsert).toHaveBeenCalledWith(
      expect.objectContaining({ userId: USER })
    )
    expect(remove).not.toHaveBeenCalled()
  })

  it('removes an alumni with nothing to show', async () => {
    const remove = vi.fn(async () => {})
    const outcome = await reprojectMember(
      {
        findProfile: async () => null,
        findShowcase: async () => [],
        upsert: vi.fn(),
        remove,
      },
      USER
    )
    expect(outcome).toBe('removed')
    expect(remove).toHaveBeenCalledWith(USER)
  })
})

describe('discoveryEventHandlers', () => {
  it('reprojects on profile and member changes, and ignores bad payloads', async () => {
    const findProfile = vi.fn(async () => null)
    const handlers = discoveryEventHandlers({
      findProfile,
      findShowcase: async () => [],
      upsert: vi.fn(),
      remove: vi.fn(async () => {}),
    })
    await handlers['profile.changed'][0]({
      type: 'profile.changed',
      payload: { userId: USER },
    })
    expect(Object.keys(handlers)).toEqual(
      expect.arrayContaining(['profile.hidden', 'profile.restored'])
    )
    await handlers['member.changed'][0]({
      type: 'member.changed',
      payload: { userId: 42 },
    })
    expect(findProfile).toHaveBeenCalledTimes(1)
  })
})

describe('rebuildIndex', () => {
  it('walks every profile and drops entries left over', async () => {
    const pages = [['a', 'b'], ['c'], []]
    const removeOthers = vi.fn(async () => {})
    const report = await rebuildIndex(
      {
        findProfile: async userId => (userId === 'b' ? null : profile),
        findShowcase: async () => [],
        upsert: vi.fn(async () => {}),
        remove: vi.fn(async () => {}),
      },
      async () => pages.shift() ?? [],
      removeOthers
    )
    expect(report).toEqual({ indexed: 2, removed: 1 })
    expect(removeOthers).toHaveBeenCalledWith(['a', 'c'])
  })
})
