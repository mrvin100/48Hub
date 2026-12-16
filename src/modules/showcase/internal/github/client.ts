import { toSnapshot, type RepoRef, type RepoSnapshot } from '../domain/github'

export type RepoLookup =
  | { status: 'ok'; repo: RepoSnapshot }
  | { status: 'not-found' }
  | { status: 'unavailable' }

export interface GitHubClient {
  repo: (ref: RepoRef) => Promise<RepoLookup>
}

/**
 * Reads public repositories from GitHub's REST API. A token is optional; it
 * only raises the rate limit. Rate limits, timeouts and server errors are
 * reported as unavailable, so callers can try again later.
 */
export function createGitHubClient({
  token,
  timeoutMs = 5000,
  fetch: fetchImpl = fetch,
}: {
  token?: string
  timeoutMs?: number
  fetch?: typeof fetch
} = {}): GitHubClient {
  return {
    async repo({ owner, repo }) {
      let response: Response
      try {
        response = await fetchImpl(
          `https://api.github.com/repos/${encodeURIComponent(owner)}/${encodeURIComponent(repo)}`,
          {
            headers: {
              Accept: 'application/vnd.github+json',
              'X-GitHub-Api-Version': '2022-11-28',
              'User-Agent': '48hub',
              ...(token ? { Authorization: `Bearer ${token}` } : {}),
            },
            signal: AbortSignal.timeout(timeoutMs),
            cache: 'no-store',
          }
        )
      } catch {
        return { status: 'unavailable' }
      }
      if (response.status === 404 || response.status === 451) {
        return { status: 'not-found' }
      }
      if (!response.ok) return { status: 'unavailable' }
      const snapshot = toSnapshot(await response.json().catch(() => null))
      return snapshot
        ? { status: 'ok', repo: snapshot }
        : { status: 'not-found' }
    },
  }
}
