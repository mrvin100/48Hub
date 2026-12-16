import { describe, expect, it } from 'vitest'
import { parseRepoUrl, toSnapshot } from './github'

describe('parseRepoUrl', () => {
  it('reads repository addresses', () => {
    expect(parseRepoUrl('https://github.com/mrvin100/48hub')).toEqual({
      owner: 'mrvin100',
      repo: '48hub',
      key: 'mrvin100/48hub',
    })
    expect(parseRepoUrl('https://www.github.com/K48/Site.git/')?.key).toBe(
      'k48/site'
    )
    expect(
      parseRepoUrl('https://github.com/k48/site/tree/main/src')?.repo
    ).toBe('site')
  })

  it('refuses other sites, http and malformed paths', () => {
    for (const url of [
      'http://github.com/k48/site',
      'https://gitlab.com/k48/site',
      'https://github.com.evil.io/k48/site',
      'https://github.com/k48',
      'https://user:pw@github.com/k48/site',
      'https://github.com/-k48/site',
      'not a url',
    ]) {
      expect(parseRepoUrl(url)).toBeNull()
    }
  })
})

const repo = {
  full_name: 'k48/site',
  html_url: 'https://github.com/k48/site',
  description: '  The K48 site  ',
  language: 'TypeScript',
  stargazers_count: 12,
  topics: ['a', 'b', 'c', 'd', 'e', 'f', 'g'],
  homepage: 'https://k48.io',
  pushed_at: '2026-12-01T10:00:00Z',
  archived: false,
  private: false,
}

describe('toSnapshot', () => {
  it('keeps safe values only', () => {
    expect(toSnapshot(repo)).toEqual({
      key: 'k48/site',
      url: 'https://github.com/k48/site',
      title: 'k48/site',
      description: 'The K48 site',
      language: 'TypeScript',
      stars: 12,
      topics: ['a', 'b', 'c', 'd', 'e', 'f'],
      homepage: 'https://k48.io',
      pushedAt: new Date('2026-12-01T10:00:00Z'),
      archived: false,
    })
  })

  it('drops a homepage that is not https', () => {
    expect(
      toSnapshot({ ...repo, homepage: 'javascript:alert(1)' })?.homepage
    ).toBeNull()
  })

  it('never keeps a private repository or an odd answer', () => {
    expect(toSnapshot({ ...repo, private: true })).toBeNull()
    expect(toSnapshot({ ...repo, html_url: 'https://evil.io/x' })).toBeNull()
    expect(toSnapshot(null)).toBeNull()
  })
})
