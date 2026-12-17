import { AppError } from '@/platform/actions'

/** Error codes the identity module returns, on top of the platform ones. */
export const IDENTITY_ERRORS = {
  INVALID_CREDENTIALS: 'INVALID_CREDENTIALS',
  ACCOUNT_SUSPENDED: 'ACCOUNT_SUSPENDED',
  ACCOUNT_LOCKED: 'ACCOUNT_LOCKED',
  SESSION_EXPIRED: 'SESSION_EXPIRED',
  SIGN_IN_EXPIRED: 'SIGN_IN_EXPIRED',
  IDENTITY_UNAVAILABLE: 'IDENTITY_UNAVAILABLE',
} as const

export interface TokenPair {
  accessToken: string
  refreshToken: string
  expiresIn: number
  /** OpenID Connect ID token, kept to end the 48ID session on sign-out. */
  idToken: string | null
}

export interface PublicIdentity {
  id: string
  matricule: string
  name: string
  batch: string | null
  specialization: string | null
}

export interface FortyEightIdClient {
  /** Trades the code 48ID sent to the callback for tokens. */
  exchangeCode(input: {
    code: string
    codeVerifier: string
    redirectUri: string
  }): Promise<TokenPair>
  refresh(refreshToken: string): Promise<TokenPair>
  /** Revokes a refresh token. A token already revoked is not an error. */
  revoke(refreshToken: string): Promise<void>
  /** Public identity of a user. Needs the 48hub API key. */
  identity(userId: string): Promise<PublicIdentity | null>
  /** Account status of a matricule, or null when it does not exist. */
  status(matricule: string): Promise<string | null>
}

interface ClientOptions {
  apiUrl: string
  apiKey?: string
  /** 48hub's OpenID Connect client in 48ID. */
  oidc?: {
    clientId: string
    clientSecret: string
    tokenUrl: string
    revokeUrl: string
  } | null
  timeoutMs?: number
  fetch?: typeof fetch
}

interface ProblemDetail {
  code?: string
  detail?: string
  title?: string
}

/**
 * Talks to the 48ID API. Every call has a timeout, and every failure becomes
 * an AppError with a code the UI can translate; 48ID error details are never
 * passed through to the browser as they are.
 */
export function createFortyEightIdClient(
  options: ClientOptions
): FortyEightIdClient {
  const { apiUrl, apiKey, timeoutMs = 8000 } = options
  const doFetch = options.fetch ?? fetch

  async function call<T>(
    path: string,
    init: RequestInit & { auth?: 'api-key' } = {}
  ): Promise<{ status: number; body: T | ProblemDetail | null }> {
    const headers = new Headers(init.headers)
    headers.set('Accept', 'application/json')
    if (init.body) headers.set('Content-Type', 'application/json')
    if (init.auth === 'api-key') {
      if (!apiKey) {
        throw new AppError(
          IDENTITY_ERRORS.IDENTITY_UNAVAILABLE,
          'FORTYEIGHT_ID_API_KEY is not set'
        )
      }
      headers.set('X-API-Key', apiKey)
    }

    let response: Response
    try {
      response = await doFetch(`${apiUrl}${path}`, {
        ...init,
        headers,
        cache: 'no-store',
        signal: AbortSignal.timeout(timeoutMs),
      })
    } catch {
      throw new AppError(
        IDENTITY_ERRORS.IDENTITY_UNAVAILABLE,
        '48ID could not be reached'
      )
    }

    const text = await response.text()
    let body: T | ProblemDetail | null = null
    if (text) {
      try {
        body = JSON.parse(text)
      } catch {
        body = null
      }
    }
    if (response.status >= 500) {
      throw new AppError(
        IDENTITY_ERRORS.IDENTITY_UNAVAILABLE,
        `48ID answered ${response.status}`
      )
    }
    return { status: response.status, body }
  }

  function oidcOrThrow() {
    if (!options.oidc) {
      throw new AppError(
        IDENTITY_ERRORS.IDENTITY_UNAVAILABLE,
        'FORTYEIGHT_ID_CLIENT_ID and FORTYEIGHT_ID_CLIENT_SECRET are not set'
      )
    }
    return options.oidc
  }

  /** Form-encoded call to an OAuth2 endpoint, with 48hub's client secret. */
  async function tokenCall(
    url: string,
    form: Record<string, string>
  ): Promise<{ status: number; body: RawTokens | RawOAuthError | null }> {
    const { clientId, clientSecret } = oidcOrThrow()
    const credentials = Buffer.from(
      `${encodeURIComponent(clientId)}:${encodeURIComponent(clientSecret)}`
    ).toString('base64')
    let response: Response
    try {
      response = await doFetch(url, {
        method: 'POST',
        headers: {
          Accept: 'application/json',
          'Content-Type': 'application/x-www-form-urlencoded',
          Authorization: `Basic ${credentials}`,
        },
        body: new URLSearchParams(form).toString(),
        cache: 'no-store',
        signal: AbortSignal.timeout(timeoutMs),
      })
    } catch {
      throw new AppError(
        IDENTITY_ERRORS.IDENTITY_UNAVAILABLE,
        '48ID could not be reached'
      )
    }
    const text = await response.text()
    let body: RawTokens | RawOAuthError | null = null
    try {
      body = text ? JSON.parse(text) : null
    } catch {
      body = null
    }
    if (response.status >= 500 || response.status === 401) {
      // 401 means 48ID does not accept 48hub's client id or secret.
      throw new AppError(
        IDENTITY_ERRORS.IDENTITY_UNAVAILABLE,
        `48ID answered ${response.status} on ${new URL(url).pathname}`
      )
    }
    return { status: response.status, body }
  }

  return {
    async exchangeCode({ code, codeVerifier, redirectUri }) {
      const { status, body } = await tokenCall(oidcOrThrow().tokenUrl, {
        grant_type: 'authorization_code',
        code,
        code_verifier: codeVerifier,
        redirect_uri: redirectUri,
      })
      if (status === 400) {
        // The code was already used, has expired, or the verifier is wrong.
        throw new AppError(
          IDENTITY_ERRORS.SIGN_IN_EXPIRED,
          `48ID refused the sign-in code (${(body as RawOAuthError | null)?.error ?? status})`
        )
      }
      return tokensFrom(status, body, IDENTITY_ERRORS.IDENTITY_UNAVAILABLE)
    },

    async refresh(refreshToken) {
      const { status, body } = await tokenCall(oidcOrThrow().tokenUrl, {
        grant_type: 'refresh_token',
        refresh_token: refreshToken,
      })
      return tokensFrom(status, body, IDENTITY_ERRORS.SESSION_EXPIRED)
    },

    async revoke(refreshToken) {
      // 48ID answers 200 for a token it does not know, as RFC 7009 asks, so
      // only network and 5xx errors are thrown.
      await tokenCall(oidcOrThrow().revokeUrl, {
        token: refreshToken,
        token_type_hint: 'refresh_token',
      })
    },

    async identity(userId) {
      const { status, body } = await call<RawIdentity>(
        `/users/${encodeURIComponent(userId)}/identity`,
        { auth: 'api-key' }
      )
      if (status === 404) return null
      const raw = body as RawIdentity | null
      if (status !== 200 || !raw?.id) {
        throw new AppError(
          IDENTITY_ERRORS.IDENTITY_UNAVAILABLE,
          `Unexpected 48ID identity answer (${status})`
        )
      }
      return {
        id: raw.id,
        matricule: raw.matricule,
        name: raw.name,
        batch: raw.batch || null,
        specialization: raw.specialization || null,
      }
    },

    async status(matricule) {
      const { status, body } = await call<RawExists>(
        `/users/${encodeURIComponent(matricule)}/exists`,
        { auth: 'api-key' }
      )
      const raw = body as RawExists | null
      if (status !== 200 || !raw) {
        throw new AppError(
          IDENTITY_ERRORS.IDENTITY_UNAVAILABLE,
          `Unexpected 48ID status answer (${status})`
        )
      }
      return raw.exists ? (raw.status ?? null) : null
    },
  }
}

interface RawTokens {
  access_token: string
  refresh_token: string
  expires_in: number
  id_token?: string
}

interface RawOAuthError {
  error?: string
}

function tokensFrom(
  status: number,
  body: RawTokens | RawOAuthError | null,
  failure: string
): TokenPair {
  const raw = body as RawTokens | null
  if (status !== 200 || !raw?.access_token || !raw.refresh_token) {
    throw new AppError(
      failure,
      `48ID did not return tokens (${(body as RawOAuthError | null)?.error ?? status})`
    )
  }
  return {
    accessToken: raw.access_token,
    refreshToken: raw.refresh_token,
    expiresIn: raw.expires_in,
    idToken: raw.id_token ?? null,
  }
}

interface RawIdentity {
  id: string
  matricule: string
  name: string
  batch?: string
  specialization?: string
}

interface RawExists {
  exists: boolean
  status?: string
}
