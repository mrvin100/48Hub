import type { ProfileBlock, ProfileRecord } from './profile'
import { PROFILE_BLOCKS } from './profile'

/** At least this many skills make the skills block count as done. */
export const MIN_SKILLS = 3

export interface Completeness {
  /** Share of blocks that visitors can see, from 0 to 100. */
  percent: number
  /** Blocks filled and public. */
  done: ProfileBlock[]
  /** Blocks filled but kept private: visitors do not see them. */
  hidden: ProfileBlock[]
  /** Blocks still empty. */
  missing: ProfileBlock[]
}

type Fields = Pick<
  ProfileRecord,
  | 'headline'
  | 'bio'
  | 'city'
  | 'country'
  | 'availability'
  | 'openTo'
  | 'links'
  | 'skills'
  | 'visibility'
>

function isFilled(profile: Fields, block: ProfileBlock): boolean {
  switch (block) {
    case 'headline':
      return Boolean(profile.headline?.trim())
    case 'bio':
      return Boolean(profile.bio?.trim())
    case 'location':
      return Boolean(profile.city?.trim() || profile.country?.trim())
    case 'availability':
      return profile.availability !== null
    case 'openTo':
      return profile.openTo.length > 0
    case 'skills':
      return profile.skills.length >= MIN_SKILLS
    case 'links':
      return Object.values(profile.links).some(Boolean)
  }
}

/**
 * How much of the profile visitors can see. A block counts once it is
 * filled and public, so an alumni sees both what to fill and what they
 * kept private.
 */
export function profileCompleteness(profile: Fields): Completeness {
  const done: ProfileBlock[] = []
  const hidden: ProfileBlock[] = []
  const missing: ProfileBlock[] = []
  for (const block of PROFILE_BLOCKS) {
    if (!isFilled(profile, block)) missing.push(block)
    else if (profile.visibility[block] === 'public') done.push(block)
    else hidden.push(block)
  }
  return {
    percent: Math.round((done.length / PROFILE_BLOCKS.length) * 100),
    done,
    hidden,
    missing,
  }
}
