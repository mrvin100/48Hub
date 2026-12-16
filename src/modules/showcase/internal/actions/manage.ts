'use server'

import { z } from 'zod'
import { userAction } from '@/modules/identity'
import { itemIdSchema } from '../domain/item'
import {
  changeVisibility,
  defaultShowcaseDeps,
  linkGitHubRepo,
  moveItem,
  removeItem,
} from '../services'

/** Links a public GitHub repository to the signed-in alumni's profile. */
export const linkRepo = userAction({
  name: 'showcase.link-repo',
  input: z.object({ url: z.string().trim().min(1).max(300) }),
  rateLimit: { limit: 10, windowMs: 60_000 },
  handler: ({ input, actor }) =>
    linkGitHubRepo(defaultShowcaseDeps(), actor!.userId, input.url),
})

export const setItemVisibility = userAction({
  name: 'showcase.set-visibility',
  input: z.object({ id: itemIdSchema, visible: z.boolean() }),
  rateLimit: { limit: 30, windowMs: 60_000 },
  handler: ({ input, actor }) =>
    changeVisibility(
      defaultShowcaseDeps(),
      actor!.userId,
      input.id,
      input.visible
    ),
})

export const moveShowcaseItem = userAction({
  name: 'showcase.move',
  input: z.object({ id: itemIdSchema, direction: z.enum(['up', 'down']) }),
  rateLimit: { limit: 30, windowMs: 60_000 },
  handler: ({ input, actor }) =>
    moveItem(defaultShowcaseDeps(), actor!.userId, input.id, input.direction),
})

export const removeShowcaseItem = userAction({
  name: 'showcase.remove',
  input: z.object({ id: itemIdSchema }),
  rateLimit: { limit: 30, windowMs: 60_000 },
  handler: ({ input, actor }) =>
    removeItem(defaultShowcaseDeps(), actor!.userId, input.id),
})
