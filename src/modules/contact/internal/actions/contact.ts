'use server'

import { headers } from 'next/headers'
import { z } from 'zod'
import { clientKeyFromHeaders, publicAction } from '@/platform/actions'
import { userAction } from '@/modules/identity'
import { contactInputSchema } from '../domain/request'
import {
  defaultSendDeps,
  reportSpam,
  sendContactRequest,
  updateStatus,
} from '../services'

/** Sends a contact request through the relay. No account needed. */
export const sendContact = publicAction({
  name: 'contact.send',
  input: contactInputSchema,
  rateLimit: { limit: 5, windowMs: 60_000 },
  handler: async ({ input }) =>
    sendContactRequest(
      defaultSendDeps(),
      input,
      clientKeyFromHeaders(await headers())
    ),
})

const requestId = z.object({ id: z.uuid() })

export const markRequestRead = userAction({
  name: 'contact.read',
  input: requestId,
  rateLimit: { limit: 60, windowMs: 60_000 },
  handler: ({ input, actor }) => updateStatus(actor!.userId, input.id, 'read'),
})

export const archiveRequest = userAction({
  name: 'contact.archive',
  input: requestId,
  rateLimit: { limit: 60, windowMs: 60_000 },
  handler: ({ input, actor }) =>
    updateStatus(actor!.userId, input.id, 'archived'),
})

export const reportRequestAsSpam = userAction({
  name: 'contact.spam',
  input: requestId,
  rateLimit: { limit: 20, windowMs: 60_000 },
  handler: ({ input, actor }) => reportSpam(actor!.userId, input.id),
})
