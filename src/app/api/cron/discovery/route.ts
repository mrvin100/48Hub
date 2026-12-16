import { runDiscoveryRebuild } from '@/modules/discovery'
import { eventHandlers } from '@/app/_events/dispatch'

export const dynamic = 'force-dynamic'

/** Nightly: leftover events, then a full rebuild of the discovery index. */
export async function GET(request: Request) {
  return runDiscoveryRebuild(request, eventHandlers())
}
