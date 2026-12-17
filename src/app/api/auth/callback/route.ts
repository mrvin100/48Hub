import { NextResponse, type NextRequest } from 'next/server'
import { finishSignIn } from '@/modules/identity'
import { ensureOwnProfile } from '@/modules/profiles'
import { dispatchEventsAfterResponse } from '@/app/_events/dispatch'
import { localeOr, localizedPath } from '../_paths/localized'

export const dynamic = 'force-dynamic'

/**
 * 48ID sends the browser back here after the sign-in. The first time, the
 * alumni also gets their 48hub profile; a failure to create it does not
 * block the sign-in, as the alumni pages create it again on the next visit.
 */
export async function GET(request: NextRequest) {
  const origin = request.nextUrl.origin
  const result = await finishSignIn({
    origin,
    params: request.nextUrl.searchParams,
  })

  if (!result.ok) {
    const locale = localeOr(result.locale)
    const login = new URL(localizedPath(locale, '/login'), origin)
    login.searchParams.set('error', result.reason)
    return NextResponse.redirect(login, 303)
  }

  await ensureOwnProfile(result.member).catch(error =>
    console.error('[login] could not create the profile', error)
  )
  dispatchEventsAfterResponse()
  return NextResponse.redirect(
    new URL(localizedPath(localeOr(result.locale), result.next), origin),
    303
  )
}
