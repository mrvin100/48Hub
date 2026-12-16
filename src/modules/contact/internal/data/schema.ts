import { index, pgTable, text, timestamp, uuid } from 'drizzle-orm/pg-core'

/**
 * Requests sent to an alumni through the 48hub relay. The alumni's own
 * email is never stored here and never shown to the sender.
 */
export const contactRequests = pgTable(
  'contact_requests',
  {
    id: uuid().primaryKey().defaultRandom(),
    recipientId: uuid().notNull(),
    senderName: text().notNull(),
    /** Shared with the alumni only, with the sender's consent. */
    senderEmail: text().notNull(),
    organization: text(),
    /** recruitment, investment, collaboration, open-source, ngo or other. */
    kind: text().notNull(),
    message: text().notNull(),
    /** new, read, archived or spam. */
    status: text().notNull().default('new'),
    /** Keyed hashes, to count and block abuse without storing an IP. */
    senderFingerprint: text().notNull(),
    clientFingerprint: text().notNull(),
    createdAt: timestamp({ withTimezone: true }).notNull().defaultNow(),
    readAt: timestamp({ withTimezone: true }),
  },
  table => [
    index('contact_requests_recipient_idx').on(
      table.recipientId,
      table.createdAt
    ),
    index('contact_requests_sender_idx').on(
      table.senderFingerprint,
      table.createdAt
    ),
    index('contact_requests_client_idx').on(
      table.clientFingerprint,
      table.createdAt
    ),
  ]
)

/** Senders an alumni marked as spam. Their requests are dropped. */
export const contactBlocks = pgTable('contact_blocks', {
  senderFingerprint: text().primaryKey(),
  blockedAt: timestamp({ withTimezone: true }).notNull().defaultNow(),
})
