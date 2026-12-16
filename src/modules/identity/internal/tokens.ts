import {
  createRemoteJWKSet,
  errors,
  jwtVerify,
  type JWTVerifyGetKey,
} from 'jose'
import { parseRoleClaim } from './domain/roles'

export interface AccessTokenClaims {
  userId: string
  matricule: string
  name: string
  batch: string | null
  roles: string[]
  expiresAt: number
}

export type TokenCheck =
  | { valid: true; claims: AccessTokenClaims }
  | { valid: false; reason: 'expired' | 'invalid' }

const keySets = new Map<string, JWTVerifyGetKey>()

/** The 48ID public keys, fetched once and cached by jose. */
export function remoteKeys(jwksUrl: string): JWTVerifyGetKey {
  let keys = keySets.get(jwksUrl)
  if (!keys) {
    keys = createRemoteJWKSet(new URL(jwksUrl), {
      cooldownDuration: 30_000,
      cacheMaxAge: 10 * 60_000,
    })
    keySets.set(jwksUrl, keys)
  }
  return keys
}

/**
 * Verifies a 48ID access token locally: RS256 signature against the 48ID
 * public keys, issuer, and expiry. No call to 48ID per request.
 */
export async function verifyAccessToken(
  token: string,
  options: { keys: JWTVerifyGetKey; issuer: string }
): Promise<TokenCheck> {
  try {
    const { payload } = await jwtVerify(token, options.keys, {
      issuer: options.issuer,
      algorithms: ['RS256'],
      clockTolerance: 5,
    })
    if (
      typeof payload.sub !== 'string' ||
      typeof payload.matricule !== 'string' ||
      typeof payload.exp !== 'number'
    ) {
      return { valid: false, reason: 'invalid' }
    }
    return {
      valid: true,
      claims: {
        userId: payload.sub,
        matricule: payload.matricule,
        name: typeof payload.name === 'string' ? payload.name : '',
        batch:
          typeof payload.batch === 'string' && payload.batch
            ? payload.batch
            : null,
        roles: parseRoleClaim(payload.role),
        expiresAt: payload.exp,
      },
    }
  } catch (error) {
    if (error instanceof errors.JWTExpired) {
      return { valid: false, reason: 'expired' }
    }
    return { valid: false, reason: 'invalid' }
  }
}
