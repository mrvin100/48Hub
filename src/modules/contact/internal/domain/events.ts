/**
 * Events the contact module publishes through the outbox.
 *
 * contact.requested { requestId, recipientId }: a visitor sent a request
 * through the relay. The alumni is notified by email.
 */
export const CONTACT_EVENTS = {
  CONTACT_REQUESTED: 'contact.requested',
} as const
