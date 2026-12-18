import 'server-only'
import { cookies } from 'next/headers'
import { AppError } from '@/platform/actions'
import { identityConfig, type OidcSettings } from './config'
import { IDENTITY_ERRORS } from './fortyeight-id/client'
import {
  authorizationUrl,
  decodePendingSignIn,
  encodePendingSignIn,
  newPendingSignIn,
} from './oidc'
import { completeSignIn, defaultDeps, type SignedIn } from './services'
import {
  takePendingSignIn,
  writePendingSignIn,
  writeSessionCookies,
} from './session/cookies'

/** Why a sign-in did not finish, as the login page explains it. */
export type SignInFailure =
  'cancelled' | 'expired' | 'unavailable' | 'not-configured'

export type SignInStart =
  { ok: true; url: string } | { ok: false; reason: SignInFailure }

export type SignInFinish =
  | {
      ok: true
      member: SignedIn['member']
      next: string
      locale: string
      popup: boolean
    }
  | {
      ok: false
      reason: SignInFailure
      locale: string | null
      /** Null when the sign-in can no longer be matched to how it started. */
      popup: boolean | null
    }

/** The callback 48ID sends people back to, as registered in 48ID. */
export function redirectUriFor(oidc: OidcSettings, origin: string): string {
  return oidc.redirectUri ?? `${origin}/api/auth/callback`
}

/**
 * Starts a sign-in: remembers state, nonce and PKCE verifier in a
 * short-lived cookie and returns the 48ID page to send the browser to.
 */
export async function beginSignIn(input: {
  origin: string
  next: string | null
  locale: string
  popup?: boolean
}): Promise<SignInStart> {
  const config = identityConfig()
  if (!config.oidc) {
    console.error(
      '[identity] sign-in needs FORTYEIGHT_ID_CLIENT_ID and FORTYEIGHT_ID_CLIENT_SECRET'
    )
    return { ok: false, reason: 'not-configured' }
  }
  const pending = newPendingSignIn(
    input.next ?? '/me',
    input.locale,
    input.popup === true
  )
  writePendingSignIn(
    await cookies(),
    encodePendingSignIn(pending),
    config.secureCookies
  )
  return {
    ok: true,
    url: authorizationUrl(config.oidc, {
      redirectUri: redirectUriFor(config.oidc, input.origin),
      pending,
    }),
  }
}

/**
 * Handles 48ID's redirect back to 48hub: checks it answers the sign-in this
 * browser started, finishes it and opens the 48hub session.
 */
export async function finishSignIn(input: {
  origin: string
  params: URLSearchParams
}): Promise<SignInFinish> {
  const config = identityConfig()
  const store = await cookies()
  const pending = decodePendingSignIn(
    takePendingSignIn(store, config.secureCookies)
  )
  if (!config.oidc) {
    return {
      ok: false,
      reason: 'not-configured',
      locale: pending?.locale ?? null,
      popup: pending ? pending.popup === true : null,
    }
  }
  if (!pending) {
    // Started more than ten minutes ago, or in another browser.
    return { ok: false, reason: 'expired', locale: null, popup: null }
  }

  const error = input.params.get('error')
  if (error) {
    return {
      ok: false,
      reason: error === 'access_denied' ? 'cancelled' : 'unavailable',
      locale: pending.locale,
      popup: pending.popup === true,
    }
  }
  const code = input.params.get('code')
  if (!code || input.params.get('state') !== pending.state) {
    return {
      ok: false,
      reason: 'expired',
      locale: pending.locale,
      popup: pending.popup === true,
    }
  }

  try {
    const signedIn = await completeSignIn(defaultDeps(), {
      code,
      codeVerifier: pending.codeVerifier,
      redirectUri: redirectUriFor(config.oidc, input.origin),
      nonce: pending.nonce,
    })
    writeSessionCookies(store, signedIn.tokens, config.secureCookies)
    return {
      ok: true,
      member: signedIn.member,
      next: pending.next,
      locale: pending.locale,
      popup: pending.popup === true,
    }
  } catch (cause) {
    if (
      cause instanceof AppError &&
      cause.code === IDENTITY_ERRORS.SIGN_IN_EXPIRED
    ) {
      return {
        ok: false,
        reason: 'expired',
        locale: pending.locale,
        popup: pending.popup === true,
      }
    }
    console.error('[identity] sign-in could not be finished', cause)
    return {
      ok: false,
      reason: 'unavailable',
      locale: pending.locale,
      popup: pending.popup === true,
    }
  }
}
