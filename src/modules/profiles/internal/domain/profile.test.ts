import { describe, expect, it } from 'vitest'
import {
  defaultHandle,
  defaultVisibility,
  isValidHandle,
  isValidLink,
  normalizeSkill,
  normalizeSkills,
  profileInputSchema,
} from './profile'

describe('handles', () => {
  it('accepts short lowercase addresses', () => {
    expect(isValidHandle('k48-b1-1')).toBe(true)
    expect(isValidHandle('awa-dev')).toBe(true)
  })

  it('refuses reserved, malformed or too short handles', () => {
    for (const handle of [
      'me',
      'admin',
      'a',
      '-awa',
      'awa-',
      'a--b',
      'Awa',
      'awa_dev',
    ]) {
      expect(isValidHandle(handle)).toBe(false)
    }
    expect(isValidHandle('a'.repeat(41))).toBe(false)
  })

  it('proposes the matricule as handle', () => {
    expect(defaultHandle('K48-B1-1')).toBe('k48-b1-1')
    expect(defaultHandle(' K48 B2/12 ')).toBe('k48-b2-12')
  })
})

describe('skills', () => {
  it('matches spellings of the same skill', () => {
    expect(normalizeSkill('Node.js')).toEqual({
      slug: 'nodejs',
      label: 'Node.js',
    })
    expect(normalizeSkill('  node   js ')?.slug).toBe('nodejs')
    expect(normalizeSkill('C++')?.slug).toBe('cplusplus')
    expect(normalizeSkill('C#')?.slug).toBe('csharp')
    expect(normalizeSkill('Électronique')?.slug).toBe('electronique')
  })

  it('drops empty skills and keeps the first spelling', () => {
    expect(normalizeSkills(['React', 'react', '...', 'Go'])).toEqual([
      { slug: 'react', label: 'React' },
      { slug: 'go', label: 'Go' },
    ])
  })
})

describe('links', () => {
  it('only accepts https and the right site', () => {
    expect(isValidLink('website', 'https://awa.dev')).toBe(true)
    expect(isValidLink('website', 'http://awa.dev')).toBe(false)
    expect(isValidLink('website', 'javascript:alert(1)')).toBe(false)
    expect(isValidLink('github', 'https://github.com/awa')).toBe(true)
    expect(isValidLink('github', 'https://github.com.evil.io/awa')).toBe(false)
    expect(isValidLink('linkedin', 'https://www.linkedin.com/in/awa')).toBe(
      true
    )
    expect(isValidLink('linkedin', 'https://user:pw@linkedin.com/in/awa')).toBe(
      false
    )
  })
})

describe('profileInputSchema', () => {
  it('fills defaults and keeps every block private', () => {
    const data = profileInputSchema.parse({ handle: 'K48-B1-1' })
    expect(data).toMatchObject({
      handle: 'k48-b1-1',
      headline: null,
      openTo: [],
      skills: [],
      links: {},
      visibility: defaultVisibility(),
    })
  })

  it('turns blank text into null and drops blank links', () => {
    const data = profileInputSchema.parse({
      handle: 'awa-dev',
      headline: '   ',
      links: { website: '', github: 'https://github.com/awa' },
    })
    expect(data.headline).toBeNull()
    expect(data.links).toEqual({ github: 'https://github.com/awa' })
  })

  it('reports invalid fields', () => {
    const result = profileInputSchema.safeParse({
      handle: 'me',
      links: { github: 'https://gitlab.com/awa' },
      skills: Array.from({ length: 16 }, (_, i) => `skill ${i}`),
    })
    expect(result.success).toBe(false)
    const paths = result.error!.issues.map(issue => issue.path.join('.'))
    expect(paths).toEqual(
      expect.arrayContaining(['handle', 'links.github', 'skills'])
    )
  })
})
