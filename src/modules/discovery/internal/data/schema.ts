import { sql } from 'drizzle-orm'
import {
  boolean,
  index,
  pgTable,
  text,
  timestamp,
  uuid,
} from 'drizzle-orm/pg-core'

/**
 * The discovery index: one row per alumni with a public profile, built from
 * the public view of the profile and rebuilt from events. Only public
 * fields are copied here.
 */
export const discoveryEntries = pgTable(
  'discovery_entries',
  {
    userId: uuid().primaryKey(),
    handle: text().notNull(),
    name: text().notNull(),
    matricule: text().notNull(),
    batch: text(),
    specialization: text(),
    headline: text(),
    city: text(),
    country: text(),
    available: boolean().notNull().default(false),
    openTo: text().array().notNull().default([]),
    skills: text().array().notNull().default([]),
    skillSlugs: text().array().notNull().default([]),
    /** Titles of the public work linked to the profile. */
    projects: text().array().notNull().default([]),
    /** Name, headline, place, specialization, cohort, skills and work, folded. */
    searchText: text().notNull(),
    updatedAt: timestamp({ withTimezone: true }).notNull().defaultNow(),
  },
  table => [
    index('discovery_entries_search_idx').using(
      'gin',
      sql`${table.searchText} gin_trgm_ops`
    ),
    index('discovery_entries_batch_idx').on(table.batch),
    index('discovery_entries_specialization_idx').on(table.specialization),
  ]
)
