import 'server-only'
import { isCronRequest } from '@/platform/cron'
import { defaultSyncDeps, syncStaleItems } from './services'

/** Nightly refresh of the GitHub repositories linked to profiles. */
export async function runShowcaseSync(request: Request): Promise<Response> {
  if (!isCronRequest(request)) {
    return Response.json({ code: 'UNAUTHENTICATED' }, { status: 401 })
  }
  const report = await syncStaleItems(defaultSyncDeps(), {
    olderThan: new Date(Date.now() - 24 * 60 * 60 * 1000),
    limit: 50,
  })
  return Response.json(report)
}
