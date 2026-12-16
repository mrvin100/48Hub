import type { PublicProfile } from '@/modules/profiles'
import type { PublicShowcaseItem } from '@/modules/showcase'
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
  /** Titles of the public work linked to the profile. */
  projects: string[]
  searchText: string
}

/**
 * Builds the index entry of an alumni from their public profile and the
 * work they chose to show.
 */
export function toEntry(
  userId: string,
  profile: PublicProfile,
  showcase: readonly PublicShowcaseItem[] = []
): DiscoveryEntry {
  const skills = profile.skills ?? []
  const languages = [
    ...new Set(showcase.map(item => item.language).filter(Boolean)),
  ] as string[]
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
    projects: showcase.map(item => item.title),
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
        ...entry.projects,
        ...languages,
      ]
        .filter(Boolean)
        .join(' ')
    ),
  }
}
