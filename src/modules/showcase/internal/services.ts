import 'server-only'
import { AppError, ERROR_CODES } from '@/platform/actions'
import { parseRepoUrl, type RepoSnapshot } from './domain/github'
import { MAX_ITEMS, publicItems, type ShowcaseItem } from './domain/item'
import { createGitHubClient, type GitHubClient } from './github/client'
import { githubToken } from './config'
import {
  applySync,
  deleteItem,
  insertGitHubItem,
  itemsOf,
  reorder,
  setVisible,
  staleGitHubItems,
} from './data/items'

export const SHOWCASE_ERRORS = {
  GITHUB_UNAVAILABLE: 'GITHUB_UNAVAILABLE',
} as const

export interface ShowcaseDeps {
  github: GitHubClient
  items: (userId: string) => Promise<ShowcaseItem[]>
  insert: (userId: string, repo: RepoSnapshot) => Promise<boolean>
  setVisible: (userId: string, id: string, visible: boolean) => Promise<boolean>
  reorder: (userId: string, ids: string[]) => Promise<void>
  remove: (userId: string, id: string) => Promise<boolean>
}

export const defaultShowcaseDeps = (): ShowcaseDeps => ({
  github: createGitHubClient({ token: githubToken() }),
  items: itemsOf,
  insert: insertGitHubItem,
  setVisible,
  reorder,
  remove: deleteItem,
})

const fieldError = (
  code: string,
  message: string,
  field: string,
  reason: string
) => new AppError(code, message, { [field]: [reason] })

/**
 * Links a public GitHub repository. The address is checked, the alumni
 * stays within the limit, the repository is read from GitHub and must be
 * public, and the same repository cannot be linked twice.
 */
export async function linkGitHubRepo(
  deps: Pick<ShowcaseDeps, 'github' | 'items' | 'insert'>,
  userId: string,
  url: string
): Promise<{ title: string }> {
  const ref = parseRepoUrl(url)
  if (!ref) {
    throw fieldError(
      ERROR_CODES.VALIDATION_ERROR,
      'Not a GitHub repository address',
      'url',
      'invalid_github_url'
    )
  }
  const items = await deps.items(userId)
  if (items.length >= MAX_ITEMS) {
    throw fieldError(
      ERROR_CODES.CONFLICT,
      'Too many linked repositories',
      'url',
      'limit_reached'
    )
  }
  if (
    items.some(
      item =>
        item.source === 'github' && parseRepoUrl(item.url)?.key === ref.key
    )
  ) {
    throw fieldError(
      ERROR_CODES.CONFLICT,
      'Already linked',
      'url',
      'already_linked'
    )
  }
  const lookup = await deps.github.repo(ref)
  if (lookup.status === 'not-found') {
    throw fieldError(
      ERROR_CODES.NOT_FOUND,
      'Repository not found',
      'url',
      'repo_not_found'
    )
  }
  if (lookup.status === 'unavailable') {
    throw new AppError(
      SHOWCASE_ERRORS.GITHUB_UNAVAILABLE,
      'GitHub cannot be reached'
    )
  }
  if (!(await deps.insert(userId, lookup.repo))) {
    throw fieldError(
      ERROR_CODES.CONFLICT,
      'Already linked',
      'url',
      'already_linked'
    )
  }
  return { title: lookup.repo.title }
}

export async function changeVisibility(
  deps: Pick<ShowcaseDeps, 'setVisible'>,
  userId: string,
  id: string,
  visible: boolean
) {
  if (!(await deps.setVisible(userId, id, visible))) {
    throw new AppError(ERROR_CODES.NOT_FOUND, 'Item not found')
  }
}

/** Moves one item a step up or down, keeping the others in order. */
export async function moveItem(
  deps: Pick<ShowcaseDeps, 'items' | 'reorder'>,
  userId: string,
  id: string,
  direction: 'up' | 'down'
) {
  const ids = (await deps.items(userId)).map(item => item.id)
  const from = ids.indexOf(id)
  if (from === -1) throw new AppError(ERROR_CODES.NOT_FOUND, 'Item not found')
  const to = direction === 'up' ? from - 1 : from + 1
  if (to < 0 || to >= ids.length) return
  ;[ids[from], ids[to]] = [ids[to], ids[from]]
  await deps.reorder(userId, ids)
}

export async function removeItem(
  deps: Pick<ShowcaseDeps, 'remove'>,
  userId: string,
  id: string
) {
  if (!(await deps.remove(userId, id))) {
    throw new AppError(ERROR_CODES.NOT_FOUND, 'Item not found')
  }
}

/** The work visitors see on an alumni's page, in the alumni's order. */
export async function publicShowcaseOf(
  deps: Pick<ShowcaseDeps, 'items'>,
  userId: string
) {
  return publicItems(await deps.items(userId))
}

export interface SyncDeps {
  github: GitHubClient
  stale: (
    olderThan: Date,
    limit: number
  ) => Promise<{ id: string; userId: string; url: string }[]>
  apply: (
    item: { id: string; userId: string },
    repo: RepoSnapshot | null
  ) => Promise<void>
}

export const defaultSyncDeps = (): SyncDeps => ({
  github: createGitHubClient({ token: githubToken() }),
  stale: staleGitHubItems,
  apply: applySync,
})

/**
 * Refreshes GitHub snapshots older than the given date. A repository that
 * GitHub no longer has is hidden from visitors; when GitHub stops
 * answering (rate limit), the run stops and the rest waits for tomorrow.
 */
export async function syncStaleItems(
  deps: SyncDeps,
  { olderThan, limit }: { olderThan: Date; limit: number }
) {
  const report = { checked: 0, updated: 0, gone: 0, stopped: false }
  for (const item of await deps.stale(olderThan, limit)) {
    const ref = parseRepoUrl(item.url)
    if (!ref) {
      await deps.apply(item, null)
      report.gone++
      continue
    }
    const lookup = await deps.github.repo(ref)
    if (lookup.status === 'unavailable') {
      report.stopped = true
      break
    }
    report.checked++
    if (lookup.status === 'ok') {
      await deps.apply(item, lookup.repo)
      report.updated++
    } else {
      await deps.apply(item, null)
      report.gone++
    }
  }
  return report
}
