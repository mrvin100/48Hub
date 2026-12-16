import 'server-only'
import { and, asc, eq, gt, inArray, ne, sql } from 'drizzle-orm'
import { db } from '@/platform/db'
import { appendEvent } from '@/platform/events'
import { PROFILE_EVENTS } from '../domain/events'
import {
  AVAILABILITIES,
  OPEN_TO,
  PROFILE_BLOCKS,
  defaultVisibility,
  type Availability,
  type OpenTo,
  type ProfileData,
  type ProfileLinks,
  type ProfileRecord,
  type Visibility,
} from '../domain/profile'
import {
  alumniProfiles,
  profileSkills,
  profileVisibility,
  skills,
} from './schema'

type ProfileRow = typeof alumniProfiles.$inferSelect

const asAvailability = (value: string | null): Availability | null =>
  (AVAILABILITIES as readonly string[]).includes(value ?? '')
    ? (value as Availability)
    : null

const asOpenTo = (values: string[]): OpenTo[] =>
  values.filter((value): value is OpenTo =>
    (OPEN_TO as readonly string[]).includes(value)
  )

async function hydrate(row: ProfileRow): Promise<ProfileRecord> {
  const [visibilityRows, skillRows] = await Promise.all([
    db()
      .select({
        block: profileVisibility.block,
        visibility: profileVisibility.visibility,
      })
      .from(profileVisibility)
      .where(eq(profileVisibility.userId, row.userId)),
    db()
      .select({ slug: skills.slug, label: profileSkills.label })
      .from(profileSkills)
      .innerJoin(skills, eq(skills.id, profileSkills.skillId))
      .where(eq(profileSkills.userId, row.userId))
      .orderBy(asc(profileSkills.position)),
  ])

  const visibility = defaultVisibility()
  for (const { block, visibility: value } of visibilityRows) {
    if ((PROFILE_BLOCKS as readonly string[]).includes(block)) {
      visibility[block as keyof typeof visibility] =
        value === 'public' ? 'public' : 'private'
    }
  }

  return {
    userId: row.userId,
    handle: row.handle,
    headline: row.headline,
    bio: row.bio,
    city: row.city,
    country: row.country,
    availability: asAvailability(row.availability),
    openTo: asOpenTo(row.openTo),
    links: row.links as ProfileLinks,
    skills: skillRows,
    visibility,
    updatedAt: row.updatedAt,
  }
}

export async function findProfileByUser(
  userId: string
): Promise<ProfileRecord | null> {
  const rows = await db()
    .select()
    .from(alumniProfiles)
    .where(eq(alumniProfiles.userId, userId))
    .limit(1)
  return rows[0] ? hydrate(rows[0]) : null
}

export async function findProfileByHandle(
  handle: string
): Promise<ProfileRecord | null> {
  const rows = await db()
    .select()
    .from(alumniProfiles)
    .where(eq(alumniProfiles.handle, handle))
    .limit(1)
  return rows[0] ? hydrate(rows[0]) : null
}

/** True when another alumni already uses this handle. */
export async function isHandleTaken(
  handle: string,
  userId: string
): Promise<boolean> {
  const rows = await db()
    .select({ userId: alumniProfiles.userId })
    .from(alumniProfiles)
    .where(
      and(eq(alumniProfiles.handle, handle), ne(alumniProfiles.userId, userId))
    )
    .limit(1)
  return rows.length > 0
}

/**
 * Creates an empty profile with every block private, unless the alumni
 * already has one. Returns false when nothing was created, for instance
 * because the handle is taken.
 */
export async function createProfileIfMissing(
  userId: string,
  handle: string
): Promise<boolean> {
  return db().transaction(async tx => {
    const rows = await tx
      .insert(alumniProfiles)
      .values({ userId, handle })
      .onConflictDoNothing()
      .returning({ userId: alumniProfiles.userId })
    if (rows.length === 0) return false
    await appendEvent(tx, profileChanged(userId))
    return true
  })
}

const profileChanged = (userId: string) => ({
  type: PROFILE_EVENTS.PROFILE_CHANGED,
  payload: { userId },
})

/** User ids of all profiles, in pages, for rebuilding read models. */
export async function profileUserIds(
  afterUserId: string | null,
  limit: number
): Promise<string[]> {
  const rows = await db()
    .select({ userId: alumniProfiles.userId })
    .from(alumniProfiles)
    .where(afterUserId ? gt(alumniProfiles.userId, afterUserId) : undefined)
    .orderBy(asc(alumniProfiles.userId))
    .limit(limit)
  return rows.map(row => row.userId)
}

/**
 * Creates or replaces the profile, its visibility and its skills in one
 * transaction, so a visitor never sees half of a change.
 */
export async function saveProfile(userId: string, data: ProfileData) {
  await db().transaction(async tx => {
    const values = {
      handle: data.handle,
      headline: data.headline,
      bio: data.bio,
      city: data.city,
      country: data.country,
      availability: data.availability,
      openTo: data.openTo,
      links: data.links,
    }
    await tx
      .insert(alumniProfiles)
      .values({ userId, ...values })
      .onConflictDoUpdate({
        target: alumniProfiles.userId,
        set: { ...values, updatedAt: sql`now()` },
      })

    await tx
      .insert(profileVisibility)
      .values(
        PROFILE_BLOCKS.map(block => ({
          userId,
          block,
          visibility: data.visibility[block] satisfies Visibility,
        }))
      )
      .onConflictDoUpdate({
        target: [profileVisibility.userId, profileVisibility.block],
        set: { visibility: sql`excluded.visibility` },
      })

    await appendEvent(tx, profileChanged(userId))

    await tx.delete(profileSkills).where(eq(profileSkills.userId, userId))
    if (data.skills.length === 0) return

    await tx
      .insert(skills)
      .values(data.skills)
      .onConflictDoNothing({ target: skills.slug })
    const stored = await tx
      .select({ id: skills.id, slug: skills.slug })
      .from(skills)
      .where(
        inArray(
          skills.slug,
          data.skills.map(skill => skill.slug)
        )
      )
    const idBySlug = new Map(stored.map(skill => [skill.slug, skill.id]))
    await tx.insert(profileSkills).values(
      data.skills.map((skill, position) => ({
        userId,
        skillId: idBySlug.get(skill.slug)!,
        label: skill.label,
        position,
      }))
    )
  })
}
