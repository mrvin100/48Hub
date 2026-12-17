import { NextResponse, type NextRequest } from 'next/server'
import { beginSignIn } from '@/modules/identity'
import { localeOr, localizedPath } from '../_paths/localized'

export const dynamic = 'force-dynamic'

/**
 * "Sign in with 48ID": sends the browser to the 48ID sign-in page. The
 * alumni types their password there, never on 48hub.
 */
export async function GET(request: NextRequest) {
  const locale = localeOr(request.nextUrl.searchParams.get('locale'))
  const started = await beginSignIn({
    origin: request.nextUrl.origin,
    next: request.nextUrl.searchParams.get('next'),
    locale,
  })
  if (!started.ok) {
    const login = new URL(
      localizedPath(locale, '/login'),
      request.nextUrl.origin
    )
    login.searchParams.set('error', started.reason)
    return NextResponse.redirect(login, 303)
  }
  return NextResponse.redirect(started.url, 303)
}
