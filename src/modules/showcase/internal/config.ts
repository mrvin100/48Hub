import 'server-only'

/** Optional GitHub token: it only raises GitHub's rate limit. */
export const githubToken = () => process.env.GITHUB_TOKEN || undefined
