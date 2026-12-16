import 'server-only'
import { isCronRequest } from '@/platform/cron'
import { identityConfig } from './config'
import { defaultDeps, syncStaleMembers } from './services'

/**
 * Handler of the scheduled identity sync. The scheduler must send
 * `Authorization: Bearer <CRON_SECRET>`; without CRON_SECRET the route is off.
 */
export async function runIdentitySync(request: Request): Promise<Response> {
  const config = identityConfig()
  if (!isCronRequest(request, config.cronSecret)) {
    return Response.json({ code: 'UNAUTHENTICATED' }, { status: 401 })
  }
  if (!config.apiKey) {
    return Response.json(
      {
        code: 'IDENTITY_UNAVAILABLE',
        message: 'FORTYEIGHT_ID_API_KEY is not set',
      },
      { status: 503 }
    )
  }
  const report = await syncStaleMembers(defaultDeps().client, {
    olderThan: new Date(Date.now() - 24 * 60 * 60 * 1000),
    limit: 200,
  })
  return Response.json(report)
}
