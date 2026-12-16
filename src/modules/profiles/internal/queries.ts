import 'server-only'
import { cache } from 'react'
import {
  defaultProfileDeps,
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
