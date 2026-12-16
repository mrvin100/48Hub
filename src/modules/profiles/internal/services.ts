import 'server-only'
import { AppError, ERROR_CODES } from '@/platform/actions'
import { getMemberIdentity, type MemberIdentity } from '@/modules/identity'
import {
  defaultHandle,
  defaultVisibility,
  isValidHandle,
  type ProfileData,
  type ProfileRecord,
} from './domain/profile'
import { toPublicProfile, type PublicProfile } from './domain/public-view'
import {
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
  identity: (userId: string) => Promise<MemberIdentity | null>
}

export const defaultProfileDeps = (): ProfileDeps => ({
  findByUser: findProfileByUser,
  findByHandle: findProfileByHandle,
  isHandleTaken,
  save: saveProfile,
  identity: getMemberIdentity,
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

/** Saves the alumni's profile. The handle must be free. */
export async function saveOwnProfile(
  deps: Pick<ProfileDeps, 'isHandleTaken' | 'save'>,
  actor: { userId: string },
  data: ProfileData
): Promise<{ handle: string }> {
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
 * no such handle, or an alumni who is not active in 48ID (ADR-04).
 */
export async function getPublicProfile(
  deps: Pick<ProfileDeps, 'findByHandle' | 'identity'>,
  handle: string
): Promise<PublicProfile | null> {
  const normalized = handle.toLowerCase()
  if (!isValidHandle(normalized)) return null
  const record = await deps.findByHandle(normalized)
  if (!record) return null
  const identity = await deps.identity(record.userId)
  if (!identity?.active) return null
  return toPublicProfile(record, identity)
}

/** The handle of an alumni's profile, if they created one. */
export async function profileHandleOf(
  deps: Pick<ProfileDeps, 'findByUser'>,
  userId: string
): Promise<string | null> {
  const record = await deps.findByUser(userId)
  return record?.handle ?? null
}
