import { runIdentitySync } from '@/modules/identity'
import { dispatchEventsAfterResponse } from '@/app/_events/dispatch'

export const dynamic = 'force-dynamic'

/** Daily refresh of the members' 48ID identity. See vercel.json. */
export async function GET(request: Request) {
  const response = await runIdentitySync(request)
  if (response.ok) dispatchEventsAfterResponse()
  return response
}
