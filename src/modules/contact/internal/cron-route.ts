import 'server-only'
import { isCronRequest } from '@/platform/cron'
import { deleteRequestsBefore } from './data/requests'
import { retentionCutoff } from './domain/retention'

/**
 * Nightly clean-up: deletes contact requests older than the retention
 * period, with the sender's name, email and message. See vercel.json.
 */
export async function runContactRetention(request: Request): Promise<Response> {
  if (!isCronRequest(request)) {
    return Response.json({ code: 'UNAUTHENTICATED' }, { status: 401 })
  }
  const deleted = await deleteRequestsBefore(retentionCutoff(new Date()))
  return Response.json({ deleted })
}
