import 'server-only'
import { profileUserIds } from './data/profiles'
import { cache } from 'react'
import {
  defaultProfileDeps,
  ensureAlumniProfile,
  type SignedInMember,
  getEditableProfile,
  getPublicProfile,
  getPublicProfileByUser,
  profileHandleOf,
} from './services'

/** The public profile behind a handle, read once per request. */
export const findPublicProfile = cache((handle: string) =>
  getPublicProfile(defaultProfileDeps(), handle)
)

/** The signed-in alumni's profile, as the edit page shows it. */
export const findEditableProfile = (actor: {
  userId: string
  matricule: string
}) => getEditableProfile(defaultProfileDeps(), actor)

/** The handle of an alumni's profile, if they created one. */
export const findProfileHandle = (userId: string) =>
  profileHandleOf(defaultProfileDeps(), userId)

/**
 * Creates the profile of an alumni who has none yet. Called right after
 * sign-in, and again by the alumni pages for accounts that signed in before
 * profiles existed.
 */
export const ensureOwnProfile = (member: SignedInMember) =>
  ensureAlumniProfile(defaultProfileDeps(), member)

/** The public view of an alumni's profile, by user id, or null. */
export const findPublicProfileByUser = (userId: string) =>
  getPublicProfileByUser(defaultProfileDeps(), userId)

/** User ids of all profiles, 500 at a time, for rebuilding read models. */
export const listProfileUserIds = (afterUserId: string | null) =>
  profileUserIds(afterUserId, 500)

/**
 * The user id behind a handle, for other modules that show data next to a
 * public profile (such as linked work). Call it only once the profile
 * itself was found public.
 */
export const findProfileOwnerId = cache(async (handle: string) => {
  const record = await defaultProfileDeps().findByHandle(handle.toLowerCase())
  return record?.userId ?? null
})
