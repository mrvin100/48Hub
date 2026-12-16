import { z } from 'zod'

/** Why a visitor gets in touch. */
export const CONTACT_KINDS = [
  'recruitment',
  'investment',
  'collaboration',
  'open-source',
  'ngo',
  'other',
] as const
export type ContactKind = (typeof CONTACT_KINDS)[number]

export const CONTACT_STATUSES = ['new', 'read', 'archived', 'spam'] as const
export type ContactStatus = (typeof CONTACT_STATUSES)[number]

/** People take longer than this to fill the form; bots usually do not. */
export const MIN_FILL_MS = 3000

/** What the contact form sends. */
export const contactInputSchema = z.object({
  handle: z.string().trim().min(3).max(40),
  name: z.string().trim().min(2).max(80),
  email: z.string().trim().toLowerCase().max(200).pipe(z.email()),
  organization: z
    .string()
    .trim()
    .max(120)
    .transform(value => (value === '' ? null : value))
    .nullable()
    .default(null),
  kind: z.enum(CONTACT_KINDS),
  message: z.string().trim().min(20).max(2000),
  /** The visitor agrees that the alumni receives their email address. */
  consent: z.literal(true),
  /** Left empty by people; filled by bots. */
  website: z.string().max(200).optional(),
  /** When the form was shown, in milliseconds since the epoch. */
  startedAt: z.number().int().nonnegative(),
})

export type ContactInput = z.output<typeof contactInputSchema>

/**
 * Signs of a bot: the hidden field is filled, or the form was sent too
 * fast. Such a request is answered like any other and dropped.
 */
export function looksAutomated(
  input: Pick<ContactInput, 'website' | 'startedAt'>,
  now: number
): boolean {
  if (input.website && input.website.trim() !== '') return true
  const elapsed = now - input.startedAt
  return elapsed < MIN_FILL_MS || elapsed > 24 * 60 * 60 * 1000
}

/** Limits on how many requests one sender or one connection can make. */
export const LIMITS = {
  perSenderPerDay: 3,
  perClientPerDay: 10,
  /** One request per sender and alumni in this many days. */
  samePairDays: 7,
} as const

/** A request as the alumni sees it in their inbox. */
export interface ContactRequest {
  id: string
  senderName: string
  senderEmail: string
  organization: string | null
  kind: ContactKind
  message: string
  status: ContactStatus
  createdAt: Date
}
