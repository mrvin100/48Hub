import type { TokenPair } from '../fortyeight-id/client'

export interface CookieWriter {
  set(
    name: string,
    value: string,
    options: {
      httpOnly: boolean
      secure: boolean
      sameSite: 'lax'
      path: string
      maxAge: number
    }
  ): unknown
  delete(name: string): unknown
}

export interface CookieReader {
  get(name: string): { value: string } | undefined
}

/**
 * Cookie names. In production the __Host- prefix makes the browser refuse
 * them unless they are Secure, set on / and bound to this exact host.
 */
export function cookieNames(secure: boolean) {
  const prefix = secure ? '__Host-' : ''
  return {
    access: `${prefix}48hub-access`,
    refresh: `${prefix}48hub-refresh`,
  }
}

/** 48ID keeps refresh tokens for 7 days. */
const REFRESH_MAX_AGE = 7 * 24 * 60 * 60

export function writeSessionCookies(
  store: CookieWriter,
  tokens: TokenPair,
  secure: boolean
) {
  const names = cookieNames(secure)
  const base = {
    httpOnly: true,
    secure,
    sameSite: 'lax' as const,
    path: '/',
  }
  store.set(names.access, tokens.accessToken, {
    ...base,
    maxAge: Math.max(60, tokens.expiresIn),
  })
  store.set(names.refresh, tokens.refreshToken, {
    ...base,
    maxAge: REFRESH_MAX_AGE,
  })
}

export function clearSessionCookies(store: CookieWriter, secure: boolean) {
  const names = cookieNames(secure)
  store.delete(names.access)
  store.delete(names.refresh)
}

export function readSessionCookies(store: CookieReader, secure: boolean) {
  const names = cookieNames(secure)
  return {
    accessToken: store.get(names.access)?.value,
    refreshToken: store.get(names.refresh)?.value,
  }
}
