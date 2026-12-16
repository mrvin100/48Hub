import { z } from 'zod'

export const REPORT_REASONS = [
  'fake',
  'impersonation',
  'inappropriate',
  'spam',
  'other',
] as const
export type ReportReason = (typeof REPORT_REASONS)[number]

/** What a report is about: a public profile, or a contact request. */
export const REPORT_TARGETS = ['profile', 'contact'] as const
export type ReportTarget = (typeof REPORT_TARGETS)[number]

export const REPORT_STATUSES = ['open', 'resolved', 'dismissed'] as const
export type ReportStatus = (typeof REPORT_STATUSES)[number]

/** What a visitor sends when they report a profile. */
export const profileReportInputSchema = z.object({
  handle: z.string().trim().min(3).max(40),
  reason: z.enum(REPORT_REASONS),
  details: z
    .string()
    .trim()
    .max(1000)
    .transform(value => (value === '' ? null : value))
    .nullable()
    .default(null),
  /** Left empty by people; filled by bots. */
  website: z.string().max(200).optional(),
})

export const moderationNoteSchema = z
  .string()
  .trim()
  .max(500)
  .transform(value => (value === '' ? null : value))
  .nullable()
  .default(null)

export interface Report {
  id: string
  target: ReportTarget
  targetUserId: string
  /** The handle at the time of the report, or the contact request id. */
  targetRef: string
  reason: ReportReason
  details: string | null
  status: ReportStatus
  createdAt: Date
}
