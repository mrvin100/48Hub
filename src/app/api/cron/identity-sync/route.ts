import { runIdentitySync } from '@/modules/identity'

export const dynamic = 'force-dynamic'

/** Daily refresh of the members' 48ID identity. See vercel.json. */
export async function GET(request: Request) {
  return runIdentitySync(request)
}
