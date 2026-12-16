import { describe, expect, it, vi } from 'vitest'
import type { RepoSnapshot } from './domain/github'
import type { ShowcaseItem } from './domain/item'
import { publicItems } from './domain/item'
import { linkGitHubRepo, moveItem, syncStaleItems } from './services'

vi.mock('@/modules/identity', () => ({}))
vi.mock('./data/items', () => ({}))

const USER = '00000000-0000-4000-8000-000000000001'
const snapshot: RepoSnapshot = {
  key: 'k48/site',
  url: 'https://github.com/k48/site',
  title: 'k48/site',
  description: null,
  language: 'TypeScript',
  stars: 1,
  topics: [],
  homepage: null,
  pushedAt: null,
  archived: false,
}

const item = (
  id: string,
  overrides: Partial<ShowcaseItem> = {}
): ShowcaseItem => ({
  id,
  source: 'github',
  url: `https://github.com/k48/${id}`,
  title: `k48/${id}`,
  description: null,
  language: null,
  stars: 0,
  topics: [],
  homepage: null,
  pushedAt: null,
  archived: false,
  visible: true,
  available: true,
  position: 0,
  ...overrides,
})

const github = (status: 'ok' | 'not-found' | 'unavailable') => ({
  repo: vi.fn(async () =>
    status === 'ok' ? { status, repo: snapshot } : ({ status } as const)
  ),
})

describe('linkGitHubRepo', () => {
  it('links a public repository', async () => {
    const insert = vi.fn(async () => true)
    const result = await linkGitHubRepo(
      { github: github('ok'), items: async () => [], insert },
      USER,
      'https://github.com/k48/site'
    )
    expect(result).toEqual({ title: 'k48/site' })
    expect(insert).toHaveBeenCalledWith(USER, snapshot)
  })

  it.each([
    ['https://gitlab.com/k48/site', [], 'ok', 'invalid_github_url'],
    [
      'https://github.com/k48/site',
      Array.from({ length: 8 }, (_, i) => item(`r${i}`)),
      'ok',
      'limit_reached',
    ],
    ['https://github.com/K48/Site', [item('site')], 'ok', 'already_linked'],
    ['https://github.com/k48/site', [], 'not-found', 'repo_not_found'],
  ] as const)('refuses %s (%s)', async (url, items, status, reason) => {
    const insert = vi.fn(async () => true)
    await expect(
      linkGitHubRepo(
        { github: github(status), items: async () => [...items], insert },
        USER,
        url
      )
    ).rejects.toMatchObject({ fieldErrors: { url: [reason] } })
    expect(insert).not.toHaveBeenCalled()
  })

  it('says when GitHub cannot be reached', async () => {
    await expect(
      linkGitHubRepo(
        {
          github: github('unavailable'),
          items: async () => [],
          insert: vi.fn(),
        },
        USER,
        'https://github.com/k48/site'
      )
    ).rejects.toMatchObject({ code: 'GITHUB_UNAVAILABLE' })
  })
})

describe('moveItem', () => {
  it('swaps an item with its neighbour', async () => {
    const reorder = vi.fn(async () => {})
    const deps = {
      items: async () => [item('a'), item('b'), item('c')],
      reorder,
    }
    await moveItem(deps, USER, 'c', 'up')
    expect(reorder).toHaveBeenCalledWith(USER, ['a', 'c', 'b'])
  })

  it('does nothing at the edge', async () => {
    const reorder = vi.fn(async () => {})
    await moveItem(
      { items: async () => [item('a'), item('b')], reorder },
      USER,
      'a',
      'up'
    )
    expect(reorder).not.toHaveBeenCalled()
  })
})

describe('publicItems', () => {
  it('keeps visible and available work, in order, without internal fields', () => {
    const result = publicItems([
      item('b', { position: 1 }),
      item('hidden', { visible: false }),
      item('gone', { available: false }),
      item('a', { position: 0 }),
    ])
    expect(result.map(entry => entry.title)).toEqual(['k48/a', 'k48/b'])
    expect(result[0]).not.toHaveProperty('id')
    expect(result[0]).not.toHaveProperty('visible')
  })
})

describe('syncStaleItems', () => {
  const stale = async () => [
    { id: '1', userId: USER, url: 'https://github.com/k48/site' },
    { id: '2', userId: USER, url: 'https://github.com/k48/gone' },
  ]

  it('refreshes snapshots and hides repositories GitHub no longer has', async () => {
    const apply = vi.fn(async () => {})
    const repo = vi
      .fn()
      .mockResolvedValueOnce({ status: 'ok', repo: snapshot })
      .mockResolvedValueOnce({ status: 'not-found' })
    const report = await syncStaleItems(
      { github: { repo }, stale, apply },
      { olderThan: new Date(), limit: 10 }
    )
    expect(report).toEqual({ checked: 2, updated: 1, gone: 1, stopped: false })
    expect(apply).toHaveBeenNthCalledWith(
      2,
      expect.objectContaining({ id: '2' }),
      null
    )
  })

  it('stops when GitHub stops answering', async () => {
    const apply = vi.fn(async () => {})
    const report = await syncStaleItems(
      { github: github('unavailable'), stale, apply },
      { olderThan: new Date(), limit: 10 }
    )
    expect(report.stopped).toBe(true)
    expect(apply).not.toHaveBeenCalled()
  })
})
