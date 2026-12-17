import 'server-only'
import { AppError } from '@/platform/actions'
import { identityConfig } from './config'
import type { HubActor } from './domain/actor'
import {
  createFortyEightIdClient,
  IDENTITY_ERRORS,
  type FortyEightIdClient,
  type TokenPair,
} from './fortyeight-id/client'
import {
  remoteKeys,
  verifyAccessToken,
  verifyIdToken,
  type IdTokenClaims,
  type TokenCheck,
} from './tokens'
import {
  hubRolesOf,
  staleMembers,
  updateMemberFromSync,
  upsertMemberOnSignIn,
  type MemberSnapshot,
} from './data/members'

export interface IdentityDeps {
  client: FortyEightIdClient
  verify: (token: string) => Promise<TokenCheck>
  verifyIdToken: (token: string, nonce: string) => Promise<IdTokenClaims | null>
  saveMember: (member: MemberSnapshot) => Promise<void>
}

export function defaultDeps(): IdentityDeps {
  const config = identityConfig()
  const keys = remoteKeys(config.jwksUrl)
  return {
    client: createFortyEightIdClient({
      apiUrl: config.apiUrl,
      apiKey: config.apiKey,
      oidc: config.oidc,
    }),
    verify: token => verifyAccessToken(token, { keys, issuer: config.issuer }),
    verifyIdToken: (token, nonce) =>
      verifyIdToken(token, {
        keys,
        issuer: config.issuer,
        audience: config.oidc?.clientId ?? '',
        nonce,
      }),
    saveMember: upsertMemberOnSignIn,
  }
}

export interface SignedIn {
  tokens: TokenPair
  member: { userId: string; matricule: string; roles: string[] }
}

/**
 * Finishes a sign-in on the 48ID page: trades the code for tokens, checks
 * the ID token answers this sign-in and the access token verifies like any
 * other, then keeps a copy of the member. 48hub never sees the password.
 */
export async function completeSignIn(
  deps: IdentityDeps,
  input: {
    code: string
    codeVerifier: string
    redirectUri: string
    nonce: string
  }
): Promise<SignedIn> {
  const tokens = await deps.client.exchangeCode(input)

  const identity = tokens.idToken
    ? await deps.verifyIdToken(tokens.idToken, input.nonce)
    : null
  const check = await deps.verify(tokens.accessToken)
  if (!identity || !check.valid || check.claims.userId !== identity.userId) {
    await deps.client.revoke(tokens.refreshToken).catch(() => undefined)
    throw new AppError(
      IDENTITY_ERRORS.IDENTITY_UNAVAILABLE,
      '48ID returned tokens that do not verify'
    )
  }

  await deps.saveMember({
    userId: identity.userId,
    matricule: identity.matricule,
    name: identity.name || check.claims.name,
    email: identity.email,
    batch: identity.batch,
    specialization: identity.specialization,
    // 48ID refuses suspended accounts, so whoever signs in is active.
    status: 'ACTIVE',
    roles: check.claims.roles,
  })

  return {
    tokens,
    member: {
      userId: identity.userId,
      matricule: identity.matricule,
      roles: check.claims.roles,
    },
  }
}

/** Builds the actor from a verified token and the 48hub roles in the database. */
export async function actorFromToken(
  token: string,
  deps: Pick<IdentityDeps, 'verify'> & {
    hubRoles: (userId: string) => Promise<string[]>
  }
): Promise<HubActor | null> {
  const check = await deps.verify(token)
  if (!check.valid) return null
  const { claims } = check
  let extra: string[] = []
  try {
    extra = await deps.hubRoles(claims.userId)
  } catch (error) {
    // The token alone is enough to know who is calling; only 48hub roles
    // are missing while the database is unreachable.
    console.error('[identity] could not read 48hub roles', error)
  }
  return {
    userId: claims.userId,
    matricule: claims.matricule,
    name: claims.name,
    batch: claims.batch,
    roles: [...new Set([...claims.roles, ...extra])],
  }
}

export const defaultHubRoles = hubRolesOf

export interface SyncReport {
  checked: number
  updated: number
  suspended: number
  failed: number
}

/**
 * Refreshes the local copy of members last synced before `olderThan`, using
 * the 48hub API key. Suspended or deleted accounts are marked SUSPENDED so
 * the other modules can hide them.
 */
export async function syncStaleMembers(
  client: FortyEightIdClient,
  options: { olderThan: Date; limit: number }
): Promise<SyncReport> {
  const report: SyncReport = { checked: 0, updated: 0, suspended: 0, failed: 0 }
  const members = await staleMembers(options.olderThan, options.limit)
  for (const member of members) {
    report.checked += 1
    try {
      const status = await client.status(member.matricule)
      if (status === null || status === 'SUSPENDED') {
        await updateMemberFromSync(member.userId, { status: 'SUSPENDED' })
        report.suspended += 1
        continue
      }
      const identity = await client.identity(member.userId)
      await updateMemberFromSync(member.userId, {
        status,
        ...(identity && {
          matricule: identity.matricule,
          name: identity.name,
          batch: identity.batch,
          specialization: identity.specialization,
        }),
      })
      report.updated += 1
    } catch (error) {
      report.failed += 1
      console.error(`[identity] sync failed for ${member.userId}`, error)
    }
  }
  return report
}
