import type { PublicProfile } from '@/modules/profiles'
import { fold } from './filters'

/**
 * One alumni in the discovery index. It holds public fields only, copied
 * from the public view of the profile, so search can never reveal a block
 * the alumni kept private.
 */
export interface DiscoveryEntry {
  userId: string
  handle: string
  name: string
  matricule: string
  batch: string | null
  specialization: string | null
  headline: string | null
  city: string | null
  country: string | null
  available: boolean
  openTo: string[]
  skills: string[]
  skillSlugs: string[]
  searchText: string
}

/** Builds the index entry of an alumni from their public profile. */
export function toEntry(
  userId: string,
  profile: PublicProfile
): DiscoveryEntry {
  const skills = profile.skills ?? []
  const entry = {
    userId,
    handle: profile.handle,
    name: profile.name,
    matricule: profile.matricule,
    batch: profile.batch,
    specialization: profile.specialization,
    headline: profile.headline ?? null,
    city: profile.location?.city ?? null,
    country: profile.location?.country ?? null,
    available: profile.availability === 'open',
    openTo: profile.openTo ?? [],
    skills: skills.map(skill => skill.label),
    skillSlugs: skills.map(skill => skill.slug),
  }
  return {
    ...entry,
    searchText: fold(
      [
        entry.name,
        entry.matricule,
        entry.headline,
        entry.city,
        entry.country,
        entry.specialization,
        entry.batch,
        ...entry.skills,
      ]
        .filter(Boolean)
        .join(' ')
    ),
  }
}
