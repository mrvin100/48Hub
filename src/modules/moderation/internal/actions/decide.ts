'use server'

import { z } from 'zod'
import { forbidden } from '@/platform/actions'
import { canModerate, userAction, type HubActor } from '@/modules/identity'
import { moderationNoteSchema } from '../domain/report'
import { dismissReport, hideProfile, restoreProfile } from '../services'

function moderator(actor: HubActor | null): HubActor {
  if (!actor || !canModerate(actor.roles)) throw forbidden()
  return actor
}

/** Hides a profile from 48hub. For 48ID admins and 48hub moderators. */
export const hideProfileAction = userAction({
  name: 'moderation.hide',
  input: z.object({
    userId: z.uuid(),
    reportId: z.uuid().nullable().default(null),
    note: moderationNoteSchema,
  }),
  rateLimit: { limit: 30, windowMs: 60_000 },
  handler: ({ input, actor }) =>
    hideProfile(
      moderator(actor).userId,
      input.userId,
      input.note,
      input.reportId
    ),
})

export const restoreProfileAction = userAction({
  name: 'moderation.restore',
  input: z.object({ userId: z.uuid(), note: moderationNoteSchema }),
  rateLimit: { limit: 30, windowMs: 60_000 },
  handler: ({ input, actor }) =>
    restoreProfile(moderator(actor).userId, input.userId, input.note),
})

export const dismissReportAction = userAction({
  name: 'moderation.dismiss',
  input: z.object({ reportId: z.uuid(), note: moderationNoteSchema }),
  rateLimit: { limit: 60, windowMs: 60_000 },
  handler: ({ input, actor }) =>
    dismissReport(moderator(actor).userId, input.reportId, input.note),
})
