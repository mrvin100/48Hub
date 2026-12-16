import { runShowcaseSync } from '@/modules/showcase'
import { dispatchEventsAfterResponse } from '@/app/_events/dispatch'

export const dynamic = 'force-dynamic'

/** Nightly refresh of the linked GitHub repositories. See vercel.json. */
export async function GET(request: Request) {
  const response = await runShowcaseSync(request)
  if (response.ok) dispatchEventsAfterResponse()
  return response
}
