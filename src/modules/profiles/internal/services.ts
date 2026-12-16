import 'server-only'
import { AppError, ERROR_CODES } from '@/platform/actions'
import { getMemberIdentity, type MemberIdentity } from '@/modules/identity'
import { isProfileHidden } from '@/modules/moderation'
import {
  defaultHandle,
  defaultVisibility,
  isAlumni,
  isValidHandle,
  looksLikeMatricule,
  type ProfileData,
  type ProfileRecord,
} from './domain/profile'
import { toPublicProfile, type PublicProfile } from './domain/public-view'
import {
  createProfileIfMissing,
  findProfileByHandle,
  findProfileByUser,
  isHandleTaken,
  saveProfile,
} from './data/profiles'

export interface ProfileDeps {
  findByUser: (userId: string) => Promise<ProfileRecord | null>
  findByHandle: (handle: string) => Promise<ProfileRecord | null>
  isHandleTaken: (handle: string, userId: string) => Promise<boolean>
  save: (userId: string, data: ProfileData) => Promise<void>
  create: (userId: string, handle: string) => Promise<boolean>
  identity: (userId: string) => Promise<MemberIdentity | null>
  isHidden: (userId: string) => Promise<boolean>
}

export const defaultProfileDeps = (): ProfileDeps => ({
  findByUser: findProfileByUser,
  findByHandle: findProfileByHandle,
  isHandleTaken,
  save: saveProfile,
  create: createProfileIfMissing,
  identity: getMemberIdentity,
  isHidden: isProfileHidden,
})

/** The profile as the alumni edits it, and whether it was ever saved. */
export interface EditableProfile {
  exists: boolean
  profile: Omit<ProfileRecord, 'userId' | 'updatedAt'>
}

/**
 * The alumni's own profile for the edit page. Before the first save it is
 * empty, with every block private and the matricule as handle.
 */
export async function getEditableProfile(
  deps: Pick<ProfileDeps, 'findByUser'>,
  actor: { userId: string; matricule: string }
): Promise<EditableProfile> {
  const record = await deps.findByUser(actor.userId)
  if (record) {
    return {
      exists: true,
      profile: {
        handle: record.handle,
        headline: record.headline,
        bio: record.bio,
        city: record.city,
        country: record.country,
        availability: record.availability,
        openTo: record.openTo,
        links: record.links,
        skills: record.skills,
        visibility: record.visibility,
      },
    }
  }
  const handle = defaultHandle(actor.matricule)
  return {
    exists: false,
    profile: {
      handle: isValidHandle(handle) ? handle : '',
      headline: null,
      bio: null,
      city: null,
      country: null,
      availability: null,
      openTo: [],
      links: {},
      skills: [],
      visibility: defaultVisibility(),
    },
  }
}

/** Who signs in, as the identity module reports it. */
export interface SignedInMember {
  userId: string
  matricule: string
  roles: readonly string[]
}

/**
 * Gives an alumni a profile the first time they sign in: empty, every block
 * private, with the matricule as handle. Accounts that are not alumni get
 * none. Returns the handle, or null when there is no profile.
 */
export async function ensureAlumniProfile(
  deps: Pick<ProfileDeps, 'findByUser' | 'create'>,
  member: SignedInMember
): Promise<string | null> {
  const existing = await deps.findByUser(member.userId)
  if (existing) return existing.handle
  if (!isAlumni(member.roles)) return null

  const base = defaultHandle(member.matricule)
  const handle = isValidHandle(base)
    ? base
    : `alumni-${member.userId.slice(0, 8)}`
  if (await deps.create(member.userId, handle)) return handle

  // The handle is taken: keep the profile, with a suffix the alumni can change.
  const fallback = `${handle.slice(0, 31)}-${member.userId.slice(0, 8)}`
  if (await deps.create(member.userId, fallback)) return fallback
  return (await deps.findByUser(member.userId))?.handle ?? null
}

/** Saves the alumni's profile. The handle must be free. */
export async function saveOwnProfile(
  deps: Pick<ProfileDeps, 'isHandleTaken' | 'save'>,
  actor: { userId: string; matricule: string },
  data: ProfileData
): Promise<{ handle: string }> {
  if (
    looksLikeMatricule(data.handle) &&
    data.handle !== defaultHandle(actor.matricule)
  ) {
    throw new AppError(
      ERROR_CODES.VALIDATION_ERROR,
      'This address belongs to another alumni',
      { handle: ['handle_taken'] }
    )
  }
  if (await deps.isHandleTaken(data.handle, actor.userId)) {
    throw new AppError(ERROR_CODES.CONFLICT, 'This address is already used', {
      handle: ['handle_taken'],
    })
  }
  await deps.save(actor.userId, data)
  return { handle: data.handle }
}

/**
 * The public profile behind a handle, or null when there is none to show:
 * no such handle, an alumni who is not active in 48ID, or a profile the
 * K48 team hid (ADR-04).
 */
export async function getPublicProfile(
  deps: Pick<ProfileDeps, 'findByHandle' | 'identity' | 'isHidden'>,
  handle: string
): Promise<PublicProfile | null> {
  const normalized = handle.toLowerCase()
  if (!isValidHandle(normalized)) return null
  const record = await deps.findByHandle(normalized)
  if (!record) return null
  return visibleProfile(deps, record)
}

/** The handle of an alumni's profile, if they created one. */
export async function profileHandleOf(
  deps: Pick<ProfileDeps, 'findByUser'>,
  userId: string
): Promise<string | null> {
  const record = await deps.findByUser(userId)
  return record?.handle ?? null
}

/**
 * The public view of an alumni's profile, by user id, or null when there is
 * nothing to show. Read models such as the discovery index are built from
 * this, so they only ever hold public data.
 */
export async function getPublicProfileByUser(
  deps: Pick<ProfileDeps, 'findByUser' | 'identity' | 'isHidden'>,
  userId: string
): Promise<PublicProfile | null> {
  const record = await deps.findByUser(userId)
  if (!record) return null
  return visibleProfile(deps, record)
}

async function visibleProfile(
  deps: Pick<ProfileDeps, 'identity' | 'isHidden'>,
  record: ProfileRecord
): Promise<PublicProfile | null> {
  const [identity, hidden] = await Promise.all([
    deps.identity(record.userId),
    deps.isHidden(record.userId),
  ])
  if (!identity?.active || hidden) return null
  return toPublicProfile(record, identity)
}
