import { pgTable, primaryKey, text, timestamp, uuid } from 'drizzle-orm/pg-core'

/**
 * A copy of the 48ID identity of each alumni who used 48hub, keyed by the
 * 48ID user id. 48ID stays the source of truth; this copy lets other modules
 * show names and cohorts without calling 48ID on every page.
 */
export const identityMembers = pgTable('identity_members', {
  userId: uuid().primaryKey(),
  matricule: text().notNull().unique(),
  name: text().notNull(),
  /**
   * From 48ID, used only to notify the member (contact requests). It never
   * leaves the server and is never shown to anyone.
   */
  email: text(),
  batch: text(),
  specialization: text(),
  /** ACTIVE, PENDING_ACTIVATION or SUSPENDED, as 48ID reports it. */
  status: text().notNull().default('ACTIVE'),
  /** Roles from 48ID, such as ADMIN or STUDENT. */
  roles: text().array().notNull().default([]),
  lastSignInAt: timestamp({ withTimezone: true }),
  syncedAt: timestamp({ withTimezone: true }).notNull().defaultNow(),
  createdAt: timestamp({ withTimezone: true }).notNull().defaultNow(),
})

/** Roles that only exist in 48hub, such as MODERATOR. */
export const identityHubRoles = pgTable(
  'identity_hub_roles',
  {
    userId: uuid()
      .notNull()
      .references(() => identityMembers.userId, { onDelete: 'cascade' }),
    role: text().notNull(),
    grantedBy: uuid(),
    grantedAt: timestamp({ withTimezone: true }).notNull().defaultNow(),
  },
  table => [primaryKey({ columns: [table.userId, table.role] })]
)
