import { describe, expect, it } from 'vitest'
import { profileCompleteness } from './completeness'
import { defaultVisibility } from './profile'

const empty = {
  headline: null,
  bio: null,
  city: null,
  country: null,
  availability: null,
  openTo: [],
  links: {},
  skills: [],
  visibility: defaultVisibility(),
}

const skills = ['ts', 'react', 'sql'].map(slug => ({ slug, label: slug }))

describe('profileCompleteness', () => {
  it('starts at zero with everything missing', () => {
    const result = profileCompleteness(empty)
    expect(result.percent).toBe(0)
    expect(result.missing).toHaveLength(7)
  })

  it('counts only filled and public blocks', () => {
    const result = profileCompleteness({
      ...empty,
      headline: 'Développeuse full stack',
      bio: 'Basée à Douala.',
      skills,
      visibility: {
        ...defaultVisibility(),
        headline: 'public',
        skills: 'public',
      },
    })
    expect(result.done).toEqual(['headline', 'skills'])
    expect(result.hidden).toEqual(['bio'])
    expect(result.percent).toBe(29)
  })

  it('needs three skills and a real link', () => {
    const result = profileCompleteness({
      ...empty,
      skills: skills.slice(0, 2),
      links: { github: '' },
    })
    expect(result.missing).toEqual(expect.arrayContaining(['skills', 'links']))
  })
})
