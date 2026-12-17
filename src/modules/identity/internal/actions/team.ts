'use server'

import { z } from 'zod'
import { userAction } from '../user-action'
import { defaultTeamDeps, grantModerator, revokeModerator } from '../team'

/** Makes a member a moderator. For 48ID admins only. */
export const grantModeratorAction = userAction({
  name: 'identity.grant-moderator',
  input: z.object({ matricule: z.string().trim().min(3).max(40) }),
  rateLimit: { limit: 20, windowMs: 60_000 },
  handler: ({ input, actor }) =>
    grantModerator(defaultTeamDeps(), actor, input.matricule),
})

/** Takes the moderator role away. For 48ID admins only. */
export const revokeModeratorAction = userAction({
  name: 'identity.revoke-moderator',
  input: z.object({ userId: z.uuid() }),
  rateLimit: { limit: 20, windowMs: 60_000 },
  handler: ({ input, actor }) =>
    revokeModerator(defaultTeamDeps(), actor, input.userId),
})
