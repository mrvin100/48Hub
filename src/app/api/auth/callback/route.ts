import { NextResponse, type NextRequest } from 'next/server'
import { finishSignIn } from '@/modules/identity'
import { ensureOwnProfile } from '@/modules/profiles'
import { dispatchEventsAfterResponse } from '@/app/_events/dispatch'
import { localeOr, localizedPath } from '../_paths/localized'
import { signInResultPage } from '../_popup/result-page'

export const dynamic = 'force-dynamic'

/**
 * 48ID sends the browser back here after the sign-in. The first time, the
 * alumni also gets their 48hub profile; a failure to create it does not
 * block the sign-in, as the alumni pages create it again on the next visit.
 * A sign-in started in the 48ID window ends on a page that closes the window
 * and sends the tab that opened it on.
 */
export async function GET(request: NextRequest) {
  const origin = request.nextUrl.origin
  const result = await finishSignIn({
    origin,
    params: request.nextUrl.searchParams,
  })

  if (!result.ok) {
    const locale = localeOr(result.locale)
    const login = `${localizedPath(locale, '/login')}?error=${result.reason}`
    if (result.popup !== false) {
      return signInResultPage({
        to: login,
        ok: false,
        when: result.popup ? 'popup' : 'maybe',
      })
    }
    return NextResponse.redirect(new URL(login, origin), 303)
  }

  await ensureOwnProfile(result.member).catch(error =>
    console.error('[login] could not create the profile', error)
  )
  dispatchEventsAfterResponse()
  const next = localizedPath(localeOr(result.locale), result.next)
  if (result.popup) {
    return signInResultPage({ to: next, ok: true, when: 'popup' })
  }
  return NextResponse.redirect(new URL(next, origin), 303)
}
