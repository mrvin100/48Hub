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
    idToken: `${prefix}48hub-id`,
    pendingSignIn: `${prefix}48hub-sign-in`,
  }
}

/** 48ID keeps refresh tokens for 7 days. */
const REFRESH_MAX_AGE = 7 * 24 * 60 * 60

/**
 * Removes a cookie by setting it again, empty and already expired, with the
 * same attributes. A plain delete leaves out Secure, and browsers then
 * ignore it for a __Host- cookie, which would keep the session alive.
 */
function expire(store: CookieWriter, name: string, secure: boolean) {
  store.set(name, '', {
    httpOnly: true,
    secure,
    sameSite: 'lax',
    path: '/',
    maxAge: 0,
  })
}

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
  // 48ID returns a new ID token with each refresh; sign-out needs the latest.
  if (tokens.idToken) {
    store.set(names.idToken, tokens.idToken, {
      ...base,
      maxAge: REFRESH_MAX_AGE,
    })
  }
}

/** A sign-in started on 48hub has ten minutes to come back to the callback. */
const PENDING_SIGN_IN_MAX_AGE = 10 * 60

export function writePendingSignIn(
  store: CookieWriter,
  value: string,
  secure: boolean
) {
  store.set(cookieNames(secure).pendingSignIn, value, {
    httpOnly: true,
    secure,
    sameSite: 'lax',
    path: '/',
    maxAge: PENDING_SIGN_IN_MAX_AGE,
  })
}

export function takePendingSignIn(
  store: CookieReader & CookieWriter,
  secure: boolean
): string | undefined {
  const name = cookieNames(secure).pendingSignIn
  const value = store.get(name)?.value
  if (value !== undefined) expire(store, name, secure)
  return value
}

export function clearSessionCookies(store: CookieWriter, secure: boolean) {
  const names = cookieNames(secure)
  expire(store, names.access, secure)
  expire(store, names.refresh, secure)
  expire(store, names.idToken, secure)
}

export function readSessionCookies(store: CookieReader, secure: boolean) {
  const names = cookieNames(secure)
  return {
    accessToken: store.get(names.access)?.value,
    refreshToken: store.get(names.refresh)?.value,
    idToken: store.get(names.idToken)?.value,
  }
}
