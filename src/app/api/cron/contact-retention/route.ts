import { runContactRetention } from '@/modules/contact'

export const dynamic = 'force-dynamic'

/** Nightly deletion of old contact requests. See vercel.json. */
export async function GET(request: Request) {
  return runContactRetention(request)
}
