/**
 * profiles module.
 *
 * Alumni profiles linked to the 48ID user id: headline, bio, location,
 * availability, what the alumni is open to, skills, links, and the
 * visibility of each block. The name, cohort and 48ID badge come from the
 * identity module and are always public.
 *
 * This file is the only entry point of the module: code outside
 * src/modules/profiles imports from here, never from its internal folder.
 */
export {
  AVAILABILITIES,
  LINK_KINDS,
  MAX_SKILLS,
  OPEN_TO,
  PROFILE_BLOCKS,
  type Availability,
  type BlockVisibility,
  type LinkKind,
  type OpenTo,
  type ProfileBlock,
  type ProfileInput,
  type ProfileLinks,
  type Skill,
  type Visibility,
} from './internal/domain/profile'
export { summaryOf, type PublicProfile } from './internal/domain/public-view'
export type { EditableProfile, SignedInMember } from './internal/services'
export { PROFILE_EVENTS } from './internal/domain/events'
export {
  ensureOwnProfile,
  findEditableProfile,
  findProfileOwnerId,
  findPublicProfileByUser,
  listProfileUserIds,
  findProfileHandle,
  findPublicProfile,
} from './internal/queries'
export { saveProfile } from './internal/actions/save-profile'
export {
  profileCompleteness,
  type Completeness,
} from './internal/domain/completeness'
