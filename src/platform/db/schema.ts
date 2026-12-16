import {
  bigserial,
  index,
  integer,
  jsonb,
  pgTable,
  text,
  timestamp,
} from 'drizzle-orm/pg-core'

/**
 * Tables shared by every module. Module tables stay in their own module.
 */

/**
 * Domain events written in the same transaction as the change that caused
 * them, then handed to the modules that listen (transactional outbox). An
 * event stays here until a handler succeeds, so nothing is lost if the
 * process stops between the write and the handling.
 */
export const outboxEvents = pgTable(
  'outbox_events',
  {
    id: bigserial({ mode: 'number' }).primaryKey(),
    /** Such as profile.changed or member.changed. */
    type: text().notNull(),
    payload: jsonb().$type<Record<string, unknown>>().notNull(),
    createdAt: timestamp({ withTimezone: true }).notNull().defaultNow(),
    processedAt: timestamp({ withTimezone: true }),
    attempts: integer().notNull().default(0),
    lastError: text(),
  },
  table => [index('outbox_events_pending_idx').on(table.processedAt, table.id)]
)
