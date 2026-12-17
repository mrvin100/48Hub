import 'server-only'
import { AppError, ERROR_CODES, forbidden } from '@/platform/actions'
import {
  findMemberByMatricule,
  grantHubRole,
  hubRoleHolders,
  revokeHubRole,
  type Member,
} from './data/members'
import type { HubActor } from './domain/actor'
import { canManageModerators } from './domain/roles'

export interface TeamDeps {
  findByMatricule: (matricule: string) => Promise<Member | null>
  grant: (userId: string, role: string, grantedBy: string) => Promise<void>
  revoke: (userId: string, role: string) => Promise<boolean>
}

export const defaultTeamDeps = (): TeamDeps => ({
  findByMatricule: findMemberByMatricule,
  grant: grantHubRole,
  revoke: revokeHubRole,
})

function admin(actor: HubActor | null): HubActor {
  if (!actor || !canManageModerators(actor.roles)) throw forbidden()
  return actor
}

/**
 * Makes a member a 48hub moderator. The member must have signed in to
 * 48hub once, so that 48hub knows them.
 */
export async function grantModerator(
  deps: TeamDeps,
  actor: HubActor | null,
  matricule: string
) {
  const granter = admin(actor)
  const member = await deps.findByMatricule(matricule)
  if (!member) {
    throw new AppError(ERROR_CODES.NOT_FOUND, 'Unknown member', {
      matricule: ['unknown_member'],
    })
  }
  if (member.status !== 'ACTIVE') {
    throw new AppError(ERROR_CODES.CONFLICT, 'Inactive member', {
      matricule: ['inactive_member'],
    })
  }
  await deps.grant(member.userId, 'MODERATOR', granter.userId)
  return { userId: member.userId, name: member.name }
}

export async function revokeModerator(
  deps: TeamDeps,
  actor: HubActor | null,
  userId: string
) {
  admin(actor)
  if (!(await deps.revoke(userId, 'MODERATOR'))) {
    throw new AppError(ERROR_CODES.NOT_FOUND, 'Not a moderator')
  }
}

/** The 48hub moderators, by name. */
export const listModerators = () => hubRoleHolders('MODERATOR')
