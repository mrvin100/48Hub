import { z } from 'zod'

const OWNER = /^[A-Za-z0-9](?:[A-Za-z0-9-]{0,37}[A-Za-z0-9])?$/
const REPO = /^[A-Za-z0-9._-]{1,100}$/

export interface RepoRef {
  owner: string
  repo: string
  /** owner/repo in lowercase, to spot a repository linked twice. */
  key: string
}

/**
 * Reads a GitHub repository address such as https://github.com/k48/48hub,
 * with or without www, .git, a trailing slash or a deeper path. Anything
 * else is refused.
 */
export function parseRepoUrl(input: string): RepoRef | null {
  let url: URL
  try {
    url = new URL(input.trim())
  } catch {
    return null
  }
  if (url.protocol !== 'https:' || url.username || url.password) return null
  if (url.hostname !== 'github.com' && url.hostname !== 'www.github.com') {
    return null
  }
  const [owner, rawRepo] = url.pathname.split('/').filter(Boolean)
  const repo = rawRepo?.replace(/\.git$/, '')
  if (!owner || !repo || !OWNER.test(owner) || !REPO.test(repo)) return null
  if (repo === '.' || repo === '..') return null
  return { owner, repo, key: `${owner}/${repo}`.toLowerCase() }
}

const httpsUrl = z
  .string()
  .trim()
  .refine(value => {
    try {
      return new URL(value).protocol === 'https:'
    } catch {
      return false
    }
  })

/** The fields 48hub keeps from GitHub's repository API. */
export const githubRepoSchema = z.object({
  full_name: z.string().min(3).max(200),
  html_url: httpsUrl.refine(value =>
    value.toLowerCase().startsWith('https://github.com/')
  ),
  description: z.string().nullable().optional(),
  language: z.string().max(50).nullable().optional(),
  stargazers_count: z.number().int().nonnegative().default(0),
  topics: z.array(z.string()).optional(),
  homepage: z.string().nullable().optional(),
  pushed_at: z.string().nullable().optional(),
  archived: z.boolean().default(false),
  private: z.boolean().default(false),
})

export interface RepoSnapshot {
  key: string
  url: string
  title: string
  description: string | null
  language: string | null
  stars: number
  topics: string[]
  homepage: string | null
  pushedAt: Date | null
  archived: boolean
}

/**
 * Turns GitHub's answer into what 48hub stores, keeping only safe values:
 * an https homepage, a short description, at most six topics. A private
 * repository is never kept.
 */
export function toSnapshot(raw: unknown): RepoSnapshot | null {
  const parsed = githubRepoSchema.safeParse(raw)
  if (!parsed.success || parsed.data.private) return null
  const repo = parsed.data
  const description = repo.description?.trim().slice(0, 300) || null
  const homepage =
    repo.homepage && httpsUrl.safeParse(repo.homepage).success
      ? repo.homepage.trim()
      : null
  const pushedAt = repo.pushed_at ? new Date(repo.pushed_at) : null
  return {
    key: repo.full_name.toLowerCase(),
    url: repo.html_url,
    title: repo.full_name,
    description,
    language: repo.language ?? null,
    stars: repo.stargazers_count,
    topics: (repo.topics ?? []).slice(0, 6),
    homepage,
    pushedAt: pushedAt && !Number.isNaN(pushedAt.getTime()) ? pushedAt : null,
    archived: repo.archived,
  }
}
