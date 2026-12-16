import { describe, expect, it } from 'vitest'
import { defaultVisibility, type ProfileRecord } from './profile'
import { summaryOf, toPublicProfile } from './public-view'

const identity = {
  matricule: 'K48-B1-1',
  name: 'Awa Ndiaye',
  batch: 'B1',
  specialization: 'Software engineering',
}

const record = (overrides: Partial<ProfileRecord> = {}): ProfileRecord => ({
  userId: '00000000-0000-4000-8000-000000000001',
  handle: 'awa-dev',
  headline: 'Backend developer',
  bio: 'I build APIs.',
  city: 'Yaoundé',
  country: 'Cameroon',
  availability: 'open',
  openTo: ['jobs'],
  links: { github: 'https://github.com/awa' },
  skills: [{ slug: 'java', label: 'Java' }],
  visibility: defaultVisibility(),
  updatedAt: new Date('2026-12-16T00:00:00Z'),
  ...overrides,
})

describe('toPublicProfile', () => {
  it('shows only the 48ID identity while every block is private', () => {
    const view = toPublicProfile(record(), identity)
    expect(view).toEqual({
      handle: 'awa-dev',
      ...identity,
      verified: true,
      updatedAt: new Date('2026-12-16T00:00:00Z'),
    })
  })

  it('adds the blocks the alumni made public', () => {
    const view = toPublicProfile(
      record({
        visibility: {
          ...defaultVisibility(),
          headline: 'public',
          skills: 'public',
        },
      }),
      identity
    )
    expect(view.headline).toBe('Backend developer')
    expect(view.skills).toEqual([{ slug: 'java', label: 'Java' }])
    expect(view).not.toHaveProperty('bio')
    expect(view).not.toHaveProperty('location')
    expect(view).not.toHaveProperty('links')
  })

  it('leaves out public blocks that are empty', () => {
    const allPublic = Object.fromEntries(
      Object.keys(defaultVisibility()).map(block => [block, 'public'])
    ) as ProfileRecord['visibility']
    const view = toPublicProfile(
      record({
        visibility: allPublic,
        headline: null,
        city: null,
        country: null,
        openTo: [],
        links: {},
      }),
      identity
    )
    expect(view).not.toHaveProperty('headline')
    expect(view).not.toHaveProperty('location')
    expect(view).not.toHaveProperty('openTo')
    expect(view).not.toHaveProperty('links')
    expect(view.bio).toBe('I build APIs.')
  })
})

describe('summaryOf', () => {
  it('prefers the headline, then the specialization and cohort', () => {
    const base = toPublicProfile(record(), identity)
    expect(summaryOf(base)).toBe('Software engineering · B1')
    expect(summaryOf({ ...base, headline: 'Backend developer' })).toBe(
      'Backend developer'
    )
  })
})
