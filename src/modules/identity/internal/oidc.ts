import { createHash, randomBytes } from 'node:crypto'

/** The values one sign-in needs to carry from its start to the callback. */
export interface PendingSignIn {
  state: string
  nonce: string
  codeVerifier: string
  /** Where to go once signed in: a local path only. */
  next: string
  locale: string
  /** Started from the sign-in window: the callback closes it instead of redirecting. */
  popup?: boolean
}

const random = () => randomBytes(32).toString('base64url')

export function newPendingSignIn(
  next: string,
  locale: string,
  popup = false
): PendingSignIn {
  return {
    state: random(),
    nonce: random(),
    codeVerifier: random(),
    next: safeNext(next),
    locale,
    ...(popup ? { popup: true } : {}),
  }
}

/** PKCE S256 challenge of a verifier. */
export function codeChallenge(verifier: string): string {
  return createHash('sha256').update(verifier).digest('base64url')
}

/** Only local paths are accepted after sign-in, never another site. */
export function safeNext(value: string | null | undefined): string {
  return value &&
    value.startsWith('/') &&
    !value.startsWith('//') &&
    !value.startsWith('/\\')
    ? value
    : '/me'
}

export function authorizationUrl(
  settings: { authorizeUrl: string; clientId: string },
  input: { redirectUri: string; pending: PendingSignIn }
): string {
  const url = new URL(settings.authorizeUrl)
  url.search = new URLSearchParams({
    response_type: 'code',
    client_id: settings.clientId,
    redirect_uri: input.redirectUri,
    scope: 'openid profile email',
    state: input.pending.state,
    nonce: input.pending.nonce,
    code_challenge: codeChallenge(input.pending.codeVerifier),
    code_challenge_method: 'S256',
    ui_locales: input.pending.locale,
  }).toString()
  return url.toString()
}

/** 48ID page that ends its own session, then sends the browser back to 48hub. */
export function endSessionUrl(
  settings: { endSessionUrl: string; clientId: string },
  input: { idToken: string; postLogoutRedirectUri: string }
): string {
  const url = new URL(settings.endSessionUrl)
  url.search = new URLSearchParams({
    id_token_hint: input.idToken,
    client_id: settings.clientId,
    post_logout_redirect_uri: input.postLogoutRedirectUri,
  }).toString()
  return url.toString()
}

/** The pending sign-in travels in a short-lived httpOnly cookie. */
export function encodePendingSignIn(pending: PendingSignIn): string {
  return Buffer.from(JSON.stringify(pending)).toString('base64url')
}

export function decodePendingSignIn(
  value: string | undefined
): PendingSignIn | null {
  if (!value) return null
  try {
    const parsed = JSON.parse(Buffer.from(value, 'base64url').toString('utf8'))
    const fields = ['state', 'nonce', 'codeVerifier', 'next', 'locale'] as const
    if (fields.some(field => typeof parsed?.[field] !== 'string')) return null
    return {
      state: parsed.state,
      nonce: parsed.nonce,
      codeVerifier: parsed.codeVerifier,
      next: safeNext(parsed.next),
      locale: parsed.locale,
      ...(parsed.popup === true ? { popup: true } : {}),
    }
  } catch {
    return null
  }
}
