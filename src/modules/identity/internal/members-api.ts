import 'server-only'
import { findMember } from './data/members'

/** What other modules may know about a member, from the local 48ID copy. */
export interface MemberIdentity {
  userId: string
  matricule: string
  name: string
  batch: string | null
  specialization: string | null
  /** False when 48ID suspended the member or has not activated them yet. */
  active: boolean
}

/**
 * The 48ID identity of a member who signed in to 48hub at least once, or
 * null. Other modules show names, cohorts and the verified badge from here,
 * and hide anyone who is not active in 48ID.
 */
export async function getMemberIdentity(
  userId: string
): Promise<MemberIdentity | null> {
  const member = await findMember(userId)
  if (!member) return null
  return {
    userId: member.userId,
    matricule: member.matricule,
    name: member.name,
    batch: member.batch,
    specialization: member.specialization,
    active: member.status === 'ACTIVE',
  }
}
