import { pgTable, text, timestamp, uuid, index } from 'drizzle-orm/pg-core'

/** Reports about a public profile or a contact request. */
export const moderationReports = pgTable(
  'moderation_reports',
  {
    id: uuid().primaryKey().defaultRandom(),
    /** profile or contact. */
    target: text().notNull(),
    /** The alumni concerned (the profile's owner, or the recipient). */
    targetUserId: uuid().notNull(),
    targetRef: text().notNull(),
    reason: text().notNull(),
    details: text(),
    /** open, resolved or dismissed. */
    status: text().notNull().default('open'),
    /** Keyed hash of who reported, to limit repeated reports. */
    reporterFingerprint: text().notNull(),
    reporterUserId: uuid(),
    createdAt: timestamp({ withTimezone: true }).notNull().defaultNow(),
    resolvedAt: timestamp({ withTimezone: true }),
    resolvedBy: uuid(),
  },
  table => [
    index('moderation_reports_status_idx').on(table.status, table.createdAt),
  ]
)

/** Profiles the K48 team hid. A hidden profile has no public page. */
export const hiddenProfiles = pgTable('moderation_hidden_profiles', {
  userId: uuid().primaryKey(),
  note: text(),
  hiddenBy: uuid().notNull(),
  hiddenAt: timestamp({ withTimezone: true }).notNull().defaultNow(),
})

/** Every moderation decision, kept for the record. */
export const moderationActions = pgTable(
  'moderation_actions',
  {
    id: uuid().primaryKey().defaultRandom(),
    actorId: uuid().notNull(),
    /** hide, restore or dismiss. */
    action: text().notNull(),
    targetUserId: uuid().notNull(),
    reportId: uuid(),
    note: text(),
    createdAt: timestamp({ withTimezone: true }).notNull().defaultNow(),
  },
  table => [index('moderation_actions_created_idx').on(table.createdAt)]
)
