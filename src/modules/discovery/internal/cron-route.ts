import 'server-only'
import { isCronRequest } from '@/platform/cron'
import { processOutbox, type EventHandlers } from '@/platform/events'
import { rebuildIndex } from './services'

/**
 * Nightly job: hands any event left in the outbox to the handlers, then
 * rebuilds the discovery index from the profiles.
 */
export async function runDiscoveryRebuild(
  request: Request,
  handlers: EventHandlers
): Promise<Response> {
  if (!isCronRequest(request)) {
    return Response.json({ code: 'UNAUTHENTICATED' }, { status: 401 })
  }
  const outbox = await processOutbox(handlers, { limit: 500 })
  const index = await rebuildIndex()
  return Response.json({ outbox, index })
}
