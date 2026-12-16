import { describe, expect, it, vi } from 'vitest'
import { createGitHubClient } from './client'

const ref = { owner: 'k48', repo: 'site', key: 'k48/site' }
const answer = (status: number, body: unknown = {}) =>
  vi.fn(async () => new Response(JSON.stringify(body), { status }))

describe('createGitHubClient', () => {
  it('reads a public repository', async () => {
    const fetch = answer(200, {
      full_name: 'k48/site',
      html_url: 'https://github.com/k48/site',
      stargazers_count: 3,
      private: false,
    })
    const client = createGitHubClient({ fetch, token: 'gh-test' })
    const result = await client.repo(ref)
    expect(result).toMatchObject({ status: 'ok', repo: { stars: 3 } })
    const [url, init] = fetch.mock.calls[0] as unknown as [string, RequestInit]
    expect(url).toBe('https://api.github.com/repos/k48/site')
    expect(new Headers(init.headers).get('authorization')).toBe(
      'Bearer gh-test'
    )
  })

  it('reports a missing repository and a busy GitHub differently', async () => {
    expect(await createGitHubClient({ fetch: answer(404) }).repo(ref)).toEqual({
      status: 'not-found',
    })
    expect(await createGitHubClient({ fetch: answer(403) }).repo(ref)).toEqual({
      status: 'unavailable',
    })
    const offline = vi.fn(async () => {
      throw new Error('offline')
    })
    expect(await createGitHubClient({ fetch: offline }).repo(ref)).toEqual({
      status: 'unavailable',
    })
  })
})
