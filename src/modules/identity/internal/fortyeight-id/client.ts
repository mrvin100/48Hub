import { AppError } from '@/platform/actions'

/** Error codes the identity module returns, on top of the platform ones. */
export const IDENTITY_ERRORS = {
  INVALID_CREDENTIALS: 'INVALID_CREDENTIALS',
  ACCOUNT_SUSPENDED: 'ACCOUNT_SUSPENDED',
  ACCOUNT_LOCKED: 'ACCOUNT_LOCKED',
  SESSION_EXPIRED: 'SESSION_EXPIRED',
  IDENTITY_UNAVAILABLE: 'IDENTITY_UNAVAILABLE',
} as const

export interface TokenPair {
  accessToken: string
  refreshToken: string
  expiresIn: number
}

export interface LoginResult extends TokenPair {
  requiresPasswordChange: boolean
  user: {
    id: string
    matricule: string
    name: string
    email: string | null
    roles: string[]
    batch: string | null
    specialization: string | null
    status: string
  }
}

export interface PublicIdentity {
  id: string
  matricule: string
  name: string
  batch: string | null
  specialization: string | null
}

export interface FortyEightIdClient {
  login(matricule: string, password: string): Promise<LoginResult>
  refresh(refreshToken: string): Promise<TokenPair>
  logout(refreshToken: string): Promise<void>
  /** Public identity of a user. Needs the 48hub API key. */
  identity(userId: string): Promise<PublicIdentity | null>
  /** Account status of a matricule, or null when it does not exist. */
  status(matricule: string): Promise<string | null>
}

interface ClientOptions {
  apiUrl: string
  apiKey?: string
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

  return {
    async login(matricule, password) {
      const { status, body } = await call<RawLogin>('/auth/login', {
        method: 'POST',
        body: JSON.stringify({ matricule, password }),
      })
      if (status === 400 || status === 401 || status === 403) {
        const code = (body as ProblemDetail | null)?.code
        throw new AppError(
          code === 'ACCOUNT_SUSPENDED' || code === 'ACCOUNT_LOCKED'
            ? code
            : IDENTITY_ERRORS.INVALID_CREDENTIALS,
          'Sign-in was refused by 48ID'
        )
      }
      if (status === 429) {
        throw new AppError('RATE_LIMITED', 'Too many sign-in attempts')
      }
      const raw = body as RawLogin | null
      if (status !== 200 || !raw?.access_token || !raw.user) {
        throw new AppError(
          IDENTITY_ERRORS.IDENTITY_UNAVAILABLE,
          `Unexpected 48ID login answer (${status})`
        )
      }
      return {
        accessToken: raw.access_token,
        refreshToken: raw.refresh_token,
        expiresIn: raw.expires_in,
        requiresPasswordChange: raw.requires_password_change === true,
        user: {
          id: raw.user.id,
          matricule: raw.user.matricule,
          name: raw.user.name,
          email: raw.user.email ?? null,
          roles: raw.user.roles ?? [],
          batch: raw.user.batch || null,
          specialization: raw.user.specialization || null,
          status: raw.user.status ?? 'ACTIVE',
        },
      }
    },

    async refresh(refreshToken) {
      const { status, body } = await call<RawTokens>('/auth/refresh', {
        method: 'POST',
        body: JSON.stringify({ refresh_token: refreshToken }),
      })
      const raw = body as RawTokens | null
      if (status !== 200 || !raw?.access_token) {
        throw new AppError(
          IDENTITY_ERRORS.SESSION_EXPIRED,
          'The 48ID session has ended'
        )
      }
      return {
        accessToken: raw.access_token,
        refreshToken: raw.refresh_token,
        expiresIn: raw.expires_in,
      }
    },

    async logout(refreshToken) {
      // 48ID answers 401 for a token it already revoked; signing out locally
      // still has to succeed, so only network and 5xx errors are thrown.
      await call('/auth/logout', {
        method: 'POST',
        body: JSON.stringify({ refresh_token: refreshToken }),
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
}

interface RawLogin extends RawTokens {
  requires_password_change?: boolean
  user?: {
    id: string
    matricule: string
    name: string
    email?: string
    roles?: string[]
    batch?: string
    specialization?: string
    status?: string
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
