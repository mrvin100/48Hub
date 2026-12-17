import 'server-only'
import type { NextRequest, NextResponse } from 'next/server'
import { identityConfig } from '../config'
import { defaultDeps } from '../services'
import {
  clearSessionCookies,
  cookieNames,
  readSessionCookies,
  writeSessionCookies,
} from './cookies'

/**
 * Runs in the proxy, before any page renders. When the access token is
 * missing or expired and a refresh token is present, it asks 48ID's token
 * endpoint for new tokens, sends the new cookies to the browser, and passes
 * them to the page being rendered so it sees the alumni as signed in. A
 * refresh token from before the OpenID Connect sign-in is refused by 48ID,
 * which simply signs that browser out.
 */
export async function refreshSessionInProxy(
  request: NextRequest,
  response: NextResponse
): Promise<NextResponse> {
  const config = identityConfig()
  const { accessToken, refreshToken } = readSessionCookies(
    request.cookies,
    config.secureCookies
  )
  if (!refreshToken) return response

  const deps = defaultDeps()
  if (accessToken) {
    const check = await deps.verify(accessToken)
    if (check.valid || check.reason === 'invalid') return response
  }

  try {
    const tokens = await deps.client.refresh(refreshToken)
    writeSessionCookies(response.cookies, tokens, config.secureCookies)
    const names = cookieNames(config.secureCookies)
    forwardRequestCookies(request, response, {
      [names.access]: tokens.accessToken,
      [names.refresh]: tokens.refreshToken,
      ...(tokens.idToken && { [names.idToken]: tokens.idToken }),
    })
  } catch {
    clearSessionCookies(response.cookies, config.secureCookies)
  }
  return response
}

/**
 * Next.js passes request headers changed by the proxy to the page through
 * these two response headers; NextResponse.next({ request }) sets the same
 * ones. They are set here because the response comes from next-intl.
 */
function forwardRequestCookies(
  request: NextRequest,
  response: NextResponse,
  updates: Record<string, string>
) {
  const current = new Map(
    request.cookies.getAll().map(cookie => [cookie.name, cookie.value])
  )
  for (const [name, value] of Object.entries(updates)) current.set(name, value)
  const header = [...current]
    .map(([name, value]) => `${name}=${encodeURIComponent(value)}`)
    .join('; ')

  const overridden = new Set(
    (response.headers.get('x-middleware-override-headers') ?? '')
      .split(',')
      .map(name => name.trim())
      .filter(Boolean)
  )
  overridden.add('cookie')
  response.headers.set(
    'x-middleware-override-headers',
    [...overridden].join(',')
  )
  response.headers.set('x-middleware-request-cookie', header)
}
