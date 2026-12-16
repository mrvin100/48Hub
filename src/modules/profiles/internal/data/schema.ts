import {
  integer,
  jsonb,
  pgTable,
  primaryKey,
  serial,
  text,
  timestamp,
  uuid,
} from 'drizzle-orm/pg-core'

/**
 * One profile per alumni, keyed by the 48ID user id. The name, matricule and
 * cohort are not copied here: they come from the identity module.
 */
export const alumniProfiles = pgTable('alumni_profiles', {
  userId: uuid().primaryKey(),
  /** End of the public address, /alumni/<handle>. */
  handle: text().notNull().unique(),
  headline: text(),
  bio: text(),
  city: text(),
  country: text(),
  /** open, listening or unavailable. */
  availability: text(),
  openTo: text().array().notNull().default([]),
  links: jsonb().$type<Record<string, string>>().notNull().default({}),
  createdAt: timestamp({ withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp({ withTimezone: true }).notNull().defaultNow(),
})

/** Public or private, for each block of a profile. A missing row is private. */
export const profileVisibility = pgTable(
  'profile_visibility',
  {
    userId: uuid()
      .notNull()
      .references(() => alumniProfiles.userId, { onDelete: 'cascade' }),
    block: text().notNull(),
    visibility: text().notNull().default('private'),
  },
  table => [primaryKey({ columns: [table.userId, table.block] })]
)

/** Skills shared by all profiles, matched by slug. */
export const skills = pgTable('skills', {
  id: serial().primaryKey(),
  slug: text().notNull().unique(),
  label: text().notNull(),
})

export const profileSkills = pgTable(
  'profile_skills',
  {
    userId: uuid()
      .notNull()
      .references(() => alumniProfiles.userId, { onDelete: 'cascade' }),
    skillId: integer()
      .notNull()
      .references(() => skills.id, { onDelete: 'cascade' }),
    /** The alumni's own spelling, such as "Node.js". */
    label: text().notNull(),
    position: integer().notNull(),
  },
  table => [primaryKey({ columns: [table.userId, table.skillId] })]
)
