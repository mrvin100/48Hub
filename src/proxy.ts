import type { NextRequest } from 'next/server'
import createMiddleware from 'next-intl/middleware'
import { refreshSessionInProxy } from '@/modules/identity'
import { routing } from './i18n/routing'

const intl = createMiddleware(routing)

export default async function proxy(request: NextRequest) {
  const response = intl(request)
  return refreshSessionInProxy(request, response)
}

export const config = {
  // Match only internationalized pathnames
  // Exclude API routes, static files, Next.js internals and the generated
  // link-preview images, which crawlers must reach without a redirect
  matcher: ['/((?!api|_next|_vercel|.*opengraph-image|.*\\..*).*)'],
}
