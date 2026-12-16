'use server'

import { headers } from 'next/headers'
import {
  clientKeyFromHeaders,
  notFound,
  publicAction,
} from '@/platform/actions'
import { getCurrentActor } from '@/modules/identity'
import { profileReportInputSchema, reportContent } from '@/modules/moderation'
import { findProfileOwnerId, findPublicProfile } from '@/modules/profiles'

/**
 * Reports a public profile to the K48 team. Open to visitors and members;
 * the profile stays online until a moderator looks at it.
 */
export const reportProfile = publicAction({
  name: 'moderation.report-profile',
  input: profileReportInputSchema,
  rateLimit: { limit: 5, windowMs: 60_000 },
  handler: async ({ input }) => {
    if (input.website && input.website.trim() !== '')
      return { received: true as const }
    const profile = await findPublicProfile(input.handle)
    const ownerId = profile ? await findProfileOwnerId(profile.handle) : null
    if (!profile || !ownerId) throw notFound()
    const actor = await getCurrentActor()
    return reportContent({
      target: 'profile',
      targetUserId: ownerId,
      targetRef: profile.handle,
      reason: input.reason,
      details: input.details,
      reporter: {
        userId: actor?.userId ?? null,
        clientKey: clientKeyFromHeaders(await headers()),
      },
    })
  },
})
