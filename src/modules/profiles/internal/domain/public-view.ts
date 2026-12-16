import type {
  Availability,
  OpenTo,
  ProfileLinks,
  ProfileRecord,
  Skill,
} from './profile'

/** The 48ID side of a public profile, always shown. */
export interface PublicIdentity {
  matricule: string
  name: string
  batch: string | null
  specialization: string | null
}

/**
 * What a visitor may see. A block the alumni kept private is absent, not
 * empty, so a page or an API cannot leak it by mistake.
 */
export interface PublicProfile extends PublicIdentity {
  handle: string
  verified: true
  headline?: string
  bio?: string
  location?: { city: string | null; country: string | null }
  availability?: Availability
  openTo?: OpenTo[]
  skills?: Skill[]
  links?: ProfileLinks
  updatedAt: Date
}

/** Builds the public view of a profile from its record and 48ID identity. */
export function toPublicProfile(
  record: ProfileRecord,
  identity: PublicIdentity
): PublicProfile {
  const isPublic = (block: keyof ProfileRecord['visibility']) =>
    record.visibility[block] === 'public'

  const view: PublicProfile = {
    handle: record.handle,
    matricule: identity.matricule,
    name: identity.name,
    batch: identity.batch,
    specialization: identity.specialization,
    verified: true,
    updatedAt: record.updatedAt,
  }

  if (isPublic('headline') && record.headline) view.headline = record.headline
  if (isPublic('bio') && record.bio) view.bio = record.bio
  if (isPublic('location') && (record.city || record.country)) {
    view.location = { city: record.city, country: record.country }
  }
  if (isPublic('availability') && record.availability) {
    view.availability = record.availability
  }
  if (isPublic('openTo') && record.openTo.length > 0) {
    view.openTo = [...record.openTo]
  }
  if (isPublic('skills') && record.skills.length > 0) {
    view.skills = record.skills.map(skill => ({ ...skill }))
  }
  if (isPublic('links') && Object.keys(record.links).length > 0) {
    view.links = { ...record.links }
  }
  return view
}

/** One line that sums up a public profile, for search results and previews. */
export function summaryOf(profile: PublicProfile): string {
  if (profile.headline) return profile.headline
  return [profile.specialization, profile.batch].filter(Boolean).join(' · ')
}
