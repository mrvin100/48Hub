import { NextResponse, type NextRequest } from 'next/server'
import { beginSignIn } from '@/modules/identity'
import { localeOr, localizedPath } from '../_paths/localized'
import { signInResultPage } from '../_popup/result-page'

export const dynamic = 'force-dynamic'

/**
 * "Sign in with 48ID": sends the browser to the 48ID sign-in page. The
 * alumni types their password there, never on 48hub. With mode=popup the
 * sign-in runs in its own window, which closes itself at the end.
 */
export async function GET(request: NextRequest) {
  const locale = localeOr(request.nextUrl.searchParams.get('locale'))
  const popup = request.nextUrl.searchParams.get('mode') === 'popup'
  const started = await beginSignIn({
    origin: request.nextUrl.origin,
    next: request.nextUrl.searchParams.get('next'),
    locale,
    popup,
  })
  if (!started.ok) {
    const login = `${localizedPath(locale, '/login')}?error=${started.reason}`
    if (popup) {
      return signInResultPage({ to: login, ok: false, when: 'popup' })
    }
    return NextResponse.redirect(new URL(login, request.nextUrl.origin), 303)
  }
  return NextResponse.redirect(started.url, 303)
}
