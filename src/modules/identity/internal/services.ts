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
import { remoteKeys, verifyAccessToken, type TokenCheck } from './tokens'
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
  saveMember: (member: MemberSnapshot) => Promise<void>
}

export function defaultDeps(): IdentityDeps {
  const config = identityConfig()
  const keys = remoteKeys(config.jwksUrl)
  return {
    client: createFortyEightIdClient({
      apiUrl: config.apiUrl,
      apiKey: config.apiKey,
    }),
    verify: token => verifyAccessToken(token, { keys, issuer: config.issuer }),
    saveMember: upsertMemberOnSignIn,
  }
}

export type SignInOutcome =
  | {
      kind: 'signed-in'
      tokens: TokenPair
      member: { userId: string; matricule: string; roles: string[] }
    }
  | { kind: 'password-change-required' }

/**
 * Signs an alumni in with their 48ID matricule and password.
 *
 * The access token 48ID returns is verified like any other before it is
 * trusted. When 48ID asks for a first password change, no 48hub session is
 * opened: the alumni changes it on the 48ID portal first, and the refresh
 * token is revoked so nothing stays open.
 */
export async function signInWithPassword(
  deps: IdentityDeps,
  credentials: { matricule: string; password: string }
): Promise<SignInOutcome> {
  const result = await deps.client.login(
    credentials.matricule,
    credentials.password
  )

  if (result.requiresPasswordChange) {
    await deps.client.logout(result.refreshToken).catch(() => undefined)
    return { kind: 'password-change-required' }
  }

  const check = await deps.verify(result.accessToken)
  if (!check.valid) {
    throw new AppError(
      IDENTITY_ERRORS.IDENTITY_UNAVAILABLE,
      `48ID returned a token that does not verify (${check.reason})`
    )
  }

  await deps.saveMember({
    userId: result.user.id,
    matricule: result.user.matricule,
    name: result.user.name,
    email: result.user.email,
    batch: result.user.batch,
    specialization: result.user.specialization,
    status: result.user.status,
    roles: check.claims.roles,
  })

  return {
    kind: 'signed-in',
    tokens: result,
    member: {
      userId: result.user.id,
      matricule: result.user.matricule,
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
