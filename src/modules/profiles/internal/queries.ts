import 'server-only'
import { cache } from 'react'
import {
  defaultProfileDeps,
  ensureAlumniProfile,
  type SignedInMember,
  getEditableProfile,
  getPublicProfile,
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
