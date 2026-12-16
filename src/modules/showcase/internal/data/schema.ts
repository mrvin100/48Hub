import {
  boolean,
  index,
  integer,
  pgTable,
  text,
  timestamp,
  uniqueIndex,
  uuid,
} from 'drizzle-orm/pg-core'

/**
 * Work an alumni links to their profile. For GitHub, the metadata is a
 * snapshot refreshed by the nightly sync; the repository stays on GitHub.
 */
export const showcaseItems = pgTable(
  'showcase_items',
  {
    id: uuid().primaryKey().defaultRandom(),
    userId: uuid().notNull(),
    /** github or lp48. */
    source: text().notNull(),
    /** owner/repo in lowercase for GitHub, to refuse duplicates. */
    externalKey: text().notNull(),
    url: text().notNull(),
    title: text().notNull(),
    description: text(),
    language: text(),
    stars: integer().notNull().default(0),
    topics: text().array().notNull().default([]),
    homepage: text(),
    pushedAt: timestamp({ withTimezone: true }),
    archived: boolean().notNull().default(false),
    visible: boolean().notNull().default(true),
    available: boolean().notNull().default(true),
    position: integer().notNull().default(0),
    syncedAt: timestamp({ withTimezone: true }).notNull().defaultNow(),
    createdAt: timestamp({ withTimezone: true }).notNull().defaultNow(),
  },
  table => [
    uniqueIndex('showcase_items_owner_key_idx').on(
      table.userId,
      table.source,
      table.externalKey
    ),
    index('showcase_items_synced_idx').on(table.syncedAt),
  ]
)
