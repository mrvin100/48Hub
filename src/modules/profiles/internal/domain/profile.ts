import { z } from 'zod'

/**
 * Blocks of a profile that the alumni can show or hide one by one. The name,
 * cohort, specialization and 48ID badge are always public (ADR-04); every
 * block below starts private until the alumni makes it public.
 */
export const PROFILE_BLOCKS = [
  'headline',
  'bio',
  'location',
  'availability',
  'openTo',
  'skills',
  'links',
] as const
export type ProfileBlock = (typeof PROFILE_BLOCKS)[number]

export const VISIBILITIES = ['public', 'private'] as const
export type Visibility = (typeof VISIBILITIES)[number]
export type BlockVisibility = Record<ProfileBlock, Visibility>

export const AVAILABILITIES = ['open', 'listening', 'unavailable'] as const
export type Availability = (typeof AVAILABILITIES)[number]

export const OPEN_TO = [
  'jobs',
  'freelance',
  'cofounding',
  'mentoring',
  'open-source',
  'volunteering',
] as const
export type OpenTo = (typeof OPEN_TO)[number]

export const LINK_KINDS = ['website', 'github', 'linkedin'] as const
export type LinkKind = (typeof LINK_KINDS)[number]
export type ProfileLinks = Partial<Record<LinkKind, string>>

export const MAX_SKILLS = 15

export function defaultVisibility(): BlockVisibility {
  return Object.fromEntries(
    PROFILE_BLOCKS.map(block => [block, 'private'])
  ) as BlockVisibility
}

/** Paths that cannot be used as a handle because pages already use them. */
const RESERVED_HANDLES = new Set([
  'admin',
  'api',
  'alumni',
  'login',
  'logout',
  'me',
  'new',
  'edit',
  'settings',
  'search',
  'universe',
  '48hub',
  '48id',
  'k48',
])

const HANDLE_PATTERN = /^[a-z0-9](?:[a-z0-9-]{1,38}[a-z0-9])$/

/** A handle is the end of the public address: 3 to 40 letters, digits or dashes. */
export function isValidHandle(handle: string): boolean {
  return (
    HANDLE_PATTERN.test(handle) &&
    !handle.includes('--') &&
    !RESERVED_HANDLES.has(handle)
  )
}

/** Only 48ID accounts with the STUDENT role (K48 alumni) get a profile. */
export function isAlumni(roles: readonly string[]): boolean {
  return roles.includes('STUDENT')
}

const MATRICULE_HANDLE = /^k48-b\d+-\d+$/

/**
 * True when a handle has the shape of a matricule, such as k48-b1-1. Such a
 * handle belongs to the alumni with that matricule, so nobody else can take
 * it.
 */
export function looksLikeMatricule(handle: string): boolean {
  return MATRICULE_HANDLE.test(handle)
}

/** The handle given at the first sign-in: the 48ID matricule. */
export function defaultHandle(matricule: string): string {
  return matricule
    .toLowerCase()
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
}

/** One skill as stored: a slug for matching and the label the alumni typed. */
export interface Skill {
  slug: string
  label: string
}

/**
 * Turns a typed skill into its normalized form, so "Node.js", "node js" and
 * "NODE.JS" are the same skill. Returns null when nothing usable is left.
 */
export function normalizeSkill(input: string): Skill | null {
  const label = input.trim().replace(/\s+/g, ' ')
  const slug = label
    .toLowerCase()
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/\+/g, 'plus')
    .replace(/#/g, 'sharp')
    .replace(/[^a-z0-9]+/g, '')
  if (!slug || label.length > 40) return null
  return { slug, label }
}

/** Keeps the first spelling of each skill and drops the empty ones. */
export function normalizeSkills(inputs: readonly string[]): Skill[] {
  const seen = new Set<string>()
  const skills: Skill[] = []
  for (const input of inputs) {
    const skill = normalizeSkill(input)
    if (!skill || seen.has(skill.slug)) continue
    seen.add(skill.slug)
    skills.push(skill)
  }
  return skills
}

const LINK_HOSTS: Record<Exclude<LinkKind, 'website'>, readonly string[]> = {
  github: ['github.com'],
  linkedin: ['linkedin.com'],
}

/** Accepts only https addresses, and the right site for GitHub and LinkedIn. */
export function isValidLink(kind: LinkKind, value: string): boolean {
  let url: URL
  try {
    url = new URL(value)
  } catch {
    return false
  }
  if (url.protocol !== 'https:' || url.username || url.password) return false
  if (kind === 'website') return true
  const host = url.hostname.replace(/^www\./, '')
  return LINK_HOSTS[kind].some(
    allowed => host === allowed || host.endsWith(`.${allowed}`)
  )
}

const optionalText = (max: number) =>
  z
    .string()
    .trim()
    .max(max)
    .transform(value => (value === '' ? null : value))
    .nullable()
    .default(null)

const linkField = (kind: LinkKind) =>
  z
    .string()
    .trim()
    .max(200)
    .refine(value => value === '' || isValidLink(kind, value), {
      message: `invalid_${kind}`,
    })
    .optional()

/** What the profile form sends. */
export const profileInputSchema = z.object({
  handle: z
    .string()
    .trim()
    .toLowerCase()
    .refine(isValidHandle, { message: 'invalid_handle' }),
  headline: optionalText(120),
  bio: optionalText(1000),
  city: optionalText(80),
  country: optionalText(80),
  availability: z.enum(AVAILABILITIES).nullable().default(null),
  openTo: z
    .array(z.enum(OPEN_TO))
    .max(OPEN_TO.length)
    .transform(values => [...new Set(values)])
    .default([]),
  skills: z
    .array(z.string().max(40))
    .max(MAX_SKILLS)
    .transform(normalizeSkills)
    .default([]),
  links: z
    .object({
      website: linkField('website'),
      github: linkField('github'),
      linkedin: linkField('linkedin'),
    })
    .transform(links => {
      const kept: ProfileLinks = {}
      for (const kind of LINK_KINDS) {
        const value = links[kind]
        if (value) kept[kind] = value
      }
      return kept
    })
    .default({}),
  visibility: z
    .object(
      Object.fromEntries(
        PROFILE_BLOCKS.map(block => [block, z.enum(VISIBILITIES)])
      ) as Record<
        ProfileBlock,
        z.ZodEnum<{ public: 'public'; private: 'private' }>
      >
    )
    .default(defaultVisibility()),
})

export type ProfileInput = z.input<typeof profileInputSchema>
export type ProfileData = z.output<typeof profileInputSchema>

/** A profile as stored, with its visibility and skills. */
export interface ProfileRecord {
  userId: string
  handle: string
  headline: string | null
  bio: string | null
  city: string | null
  country: string | null
  availability: Availability | null
  openTo: OpenTo[]
  links: ProfileLinks
  skills: Skill[]
  visibility: BlockVisibility
  updatedAt: Date
}
