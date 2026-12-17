import 'server-only'
import { and, eq, lt, sql } from 'drizzle-orm'
import { db } from '@/platform/db'
import { appendEvent } from '@/platform/events'
import { IDENTITY_EVENTS } from '../domain/events'
import { identityHubRoles, identityMembers } from './schema'

export interface MemberSnapshot {
  userId: string
  matricule: string
  name: string
  email: string | null
  batch: string | null
  specialization: string | null
  status: string
  roles: string[]
}

export type Member = typeof identityMembers.$inferSelect

/** Creates or refreshes the local copy of a member after a sign-in. */
export async function upsertMemberOnSignIn(member: MemberSnapshot) {
  const now = new Date()
  await db().transaction(async tx => {
    await tx
      .insert(identityMembers)
      .values({ ...member, lastSignInAt: now, syncedAt: now })
      .onConflictDoUpdate({
        target: identityMembers.userId,
        set: {
          matricule: member.matricule,
          name: member.name,
          // An email from 48ID replaces the stored one; a missing one keeps it.
          ...(member.email ? { email: member.email } : {}),
          batch: member.batch,
          specialization: member.specialization,
          status: member.status,
          roles: member.roles,
          lastSignInAt: now,
          syncedAt: now,
        },
      })
    await appendEvent(tx, {
      type: IDENTITY_EVENTS.MEMBER_CHANGED,
      payload: { userId: member.userId },
    })
  })
}

export async function hubRolesOf(userId: string): Promise<string[]> {
  const rows = await db()
    .select({ role: identityHubRoles.role })
    .from(identityHubRoles)
    .where(eq(identityHubRoles.userId, userId))
  return rows.map(row => row.role)
}

export async function findMember(userId: string): Promise<Member | null> {
  const rows = await db()
    .select()
    .from(identityMembers)
    .where(eq(identityMembers.userId, userId))
    .limit(1)
  return rows[0] ?? null
}

/** Members whose copy is older than the given date, oldest first. */
export async function staleMembers(olderThan: Date, limit: number) {
  return db()
    .select({
      userId: identityMembers.userId,
      matricule: identityMembers.matricule,
    })
    .from(identityMembers)
    .where(lt(identityMembers.syncedAt, olderThan))
    .orderBy(identityMembers.syncedAt)
    .limit(limit)
}

export async function updateMemberFromSync(
  userId: string,
  changes: Partial<
    Pick<Member, 'matricule' | 'name' | 'batch' | 'specialization' | 'status'>
  >
) {
  await db().transaction(async tx => {
    await tx
      .update(identityMembers)
      .set({ ...changes, syncedAt: sql`now()` })
      .where(and(eq(identityMembers.userId, userId)))
    await appendEvent(tx, {
      type: IDENTITY_EVENTS.MEMBER_CHANGED,
      payload: { userId },
    })
  })
}

export async function findMemberByMatricule(
  matricule: string
): Promise<Member | null> {
  const rows = await db()
    .select()
    .from(identityMembers)
    .where(sql`lower(${identityMembers.matricule}) = lower(${matricule})`)
    .limit(1)
  return rows[0] ?? null
}

/** Members holding a 48hub role, with who granted it and when. */
export async function hubRoleHolders(role: string) {
  return db()
    .select({
      userId: identityMembers.userId,
      matricule: identityMembers.matricule,
      name: identityMembers.name,
      grantedAt: identityHubRoles.grantedAt,
    })
    .from(identityHubRoles)
    .innerJoin(
      identityMembers,
      eq(identityMembers.userId, identityHubRoles.userId)
    )
    .where(eq(identityHubRoles.role, role))
    .orderBy(identityMembers.name)
}

export async function grantHubRole(
  userId: string,
  role: string,
  grantedBy: string
) {
  await db()
    .insert(identityHubRoles)
    .values({ userId, role, grantedBy })
    .onConflictDoNothing()
}

export async function revokeHubRole(userId: string, role: string) {
  const rows = await db()
    .delete(identityHubRoles)
    .where(
      and(eq(identityHubRoles.userId, userId), eq(identityHubRoles.role, role))
    )
    .returning({ userId: identityHubRoles.userId })
  return rows.length > 0
}
