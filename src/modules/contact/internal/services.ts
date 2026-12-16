import 'server-only'
import { AppError, ERROR_CODES } from '@/platform/actions'
import { fingerprint } from '@/platform/fingerprint'
import { sendMail, type MailMessage } from '@/platform/mail'
import type { EventHandlers } from '@/platform/events'
import { findProfileOwnerId, findPublicProfile } from '@/modules/profiles'
import { getMemberNotificationEmail } from '@/modules/identity'
import { reportContent } from '@/modules/moderation'
import { CONTACT_EVENTS } from './domain/events'
import {
  LIMITS,
  looksAutomated,
  type ContactInput,
  type ContactStatus,
} from './domain/request'
import {
  findForNotification,
  insertRequest,
  isBlocked,
  markSpam,
  recentCounts,
  setStatus,
  type NewRequest,
} from './data/requests'

export interface SendDeps {
  now: () => number
  recipientOf: (handle: string) => Promise<string | null>
  fingerprint: (value: string) => string
  isBlocked: (senderFingerprint: string) => Promise<boolean>
  counts: typeof recentCounts
  insert: (request: NewRequest) => Promise<void>
}

export const defaultSendDeps = (): SendDeps => ({
  now: () => Date.now(),
  // Only alumni with a public page can be contacted.
  recipientOf: async handle =>
    (await findPublicProfile(handle)) ? findProfileOwnerId(handle) : null,
  fingerprint: value => fingerprint(value),
  isBlocked,
  counts: recentCounts,
  insert: insertRequest,
})

const DAY = 24 * 60 * 60 * 1000

/**
 * Sends a request through the relay. The alumni's email is never revealed;
 * the sender's goes to the alumni with their consent.
 *
 * Abuse protection: bots (hidden field, too fast) and blocked senders get
 * the same answer as everyone and nothing is stored; a sender can write 3
 * requests a day, a connection 10, and the same alumni once a week.
 */
export async function sendContactRequest(
  deps: SendDeps,
  input: ContactInput,
  clientKey: string
): Promise<{ sent: true }> {
  const now = deps.now()
  const recipientId = await deps.recipientOf(input.handle)
  if (!recipientId) {
    throw new AppError(
      ERROR_CODES.NOT_FOUND,
      'This profile cannot be contacted'
    )
  }
  if (looksAutomated(input, now)) return { sent: true }

  const senderFingerprint = deps.fingerprint(`email:${input.email}`)
  const clientFingerprint = deps.fingerprint(`ip:${clientKey}`)
  if (await deps.isBlocked(senderFingerprint)) return { sent: true }

  const counts = await deps.counts({
    senderFingerprint,
    clientFingerprint,
    recipientId,
    dayAgo: new Date(now - DAY),
    pairSince: new Date(now - LIMITS.samePairDays * DAY),
  })
  if (counts.samePair > 0) {
    throw new AppError(ERROR_CODES.CONFLICT, 'Already sent', {
      form: ['already_sent'],
    })
  }
  if (
    counts.perSender >= LIMITS.perSenderPerDay ||
    counts.perClient >= LIMITS.perClientPerDay
  ) {
    throw new AppError(ERROR_CODES.RATE_LIMITED, 'Too many requests today')
  }

  await deps.insert({
    recipientId,
    senderName: input.name,
    senderEmail: input.email,
    organization: input.organization,
    kind: input.kind,
    message: input.message,
    senderFingerprint,
    clientFingerprint,
  })
  return { sent: true }
}

export async function updateStatus(
  recipientId: string,
  id: string,
  status: Exclude<ContactStatus, 'new' | 'spam'>
) {
  if (!(await setStatus(recipientId, id, status))) {
    throw new AppError(ERROR_CODES.NOT_FOUND, 'Request not found')
  }
}

/**
 * Marks a request as spam: the sender is blocked for every alumni and the
 * K48 team gets a report to look at.
 */
export async function reportSpam(
  recipientId: string,
  id: string,
  report: typeof reportContent = reportContent
) {
  if (!(await markSpam(recipientId, id))) {
    throw new AppError(ERROR_CODES.NOT_FOUND, 'Request not found')
  }
  await report({
    target: 'contact',
    targetUserId: recipientId,
    targetRef: id,
    reason: 'spam',
    details: null,
    reporter: { userId: recipientId, clientKey: 'inbox' },
  })
}

/** The notification email, written without the sender's message or email. */
export function notificationMail(
  to: string,
  request: { senderName: string; organization: string | null },
  inboxUrl: string
): MailMessage {
  const from = request.organization
    ? `${request.senderName} (${request.organization})`
    : request.senderName
  return {
    to,
    subject: 'Nouvelle demande de contact sur 48hub',
    text: [
      `Bonjour,`,
      ``,
      `${from} vous a écrit via 48hub.`,
      `Lisez la demande et répondez, si vous le souhaitez, depuis votre espace :`,
      inboxUrl,
      ``,
      `Votre adresse email n'a pas été communiquée.`,
      ``,
      `— 48hub`,
    ].join('\n'),
  }
}

/** Notifies the alumni of a new request, once the request is stored. */
export function contactEventHandlers(
  deps: {
    find: typeof findForNotification
    emailOf: (userId: string) => Promise<string | null>
    send: (message: MailMessage) => Promise<unknown>
    siteUrl: string
  } = {
    find: findForNotification,
    emailOf: getMemberNotificationEmail,
    send: sendMail,
    siteUrl: process.env.NEXT_PUBLIC_SITE_URL || 'http://localhost:3000',
  }
): EventHandlers {
  return {
    [CONTACT_EVENTS.CONTACT_REQUESTED]: [
      async ({ payload }) => {
        const requestId =
          typeof payload.requestId === 'string' ? payload.requestId : null
        if (!requestId) return
        const request = await deps.find(requestId)
        if (!request || request.status === 'spam') return
        const to = await deps.emailOf(request.recipientId)
        if (!to) return
        await deps.send(
          notificationMail(to, request, `${deps.siteUrl}/me/requests`)
        )
      },
    ],
  }
}
