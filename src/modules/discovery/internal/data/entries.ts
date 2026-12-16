import 'server-only'
import {
  and,
  arrayContains,
  asc,
  count,
  desc,
  eq,
  inArray,
  isNotNull,
  notInArray,
  or,
  sql,
  type SQL,
} from 'drizzle-orm'
import { db } from '@/platform/db'
import type { DiscoveryEntry } from '../domain/entry'
import {
  PAGE_SIZE,
  searchTerms,
  type DiscoveryFilters,
} from '../domain/filters'
import { discoveryEntries as t } from './schema'

export async function upsertEntry(entry: DiscoveryEntry) {
  const { userId, ...values } = entry
  await db()
    .insert(t)
    .values({ ...entry, updatedAt: sql`now()` })
    .onConflictDoUpdate({
      target: t.userId,
      set: { ...values, updatedAt: sql`now()` },
    })
  return userId
}

export async function deleteEntry(userId: string) {
  await db().delete(t).where(eq(t.userId, userId))
}

/** Removes entries whose alumni no longer have a public profile. */
export async function deleteEntriesExcept(keep: string[]) {
  await db()
    .delete(t)
    .where(keep.length > 0 ? notInArray(t.userId, keep) : undefined)
}

const escapeLike = (value: string) => value.replace(/[\\%_]/g, '\\$&')

type FilterKey = 'q' | 'field' | 'batch' | 'available' | 'open' | 'skill'

/**
 * SQL conditions for the filters. A search word matches when the folded
 * text contains it, or when it is close to one of its words (pg_trgm
 * word similarity), which forgives a typo such as "pyhton".
 */
function conditions(
  filters: DiscoveryFilters,
  without: FilterKey[] = []
): SQL | undefined {
  const skip = new Set(without)
  const parts: (SQL | undefined)[] = []
  if (!skip.has('q')) {
    for (const term of searchTerms(filters.q)) {
      parts.push(
        or(
          sql`${t.searchText} like ${`%${escapeLike(term)}%`}`,
          sql`${term} <% ${t.searchText}`
        )
      )
    }
  }
  if (!skip.has('field') && filters.field) {
    parts.push(eq(t.specialization, filters.field))
  }
  if (!skip.has('batch') && filters.batch)
    parts.push(eq(t.batch, filters.batch))
  if (!skip.has('available') && filters.available) {
    parts.push(eq(t.available, true))
  }
  if (!skip.has('open') && filters.open) {
    parts.push(arrayContains(t.openTo, [filters.open]))
  }
  if (!skip.has('skill') && filters.skill) {
    parts.push(arrayContains(t.skillSlugs, [filters.skill]))
  }
  return parts.length > 0 ? and(...parts) : undefined
}

export interface DirectoryCard {
  handle: string
  name: string
  matricule: string
  batch: string | null
  specialization: string | null
  headline: string | null
  city: string | null
  country: string | null
  available: boolean
  skills: string[]
  skillSlugs: string[]
}

const cardColumns = {
  handle: t.handle,
  name: t.name,
  matricule: t.matricule,
  batch: t.batch,
  specialization: t.specialization,
  headline: t.headline,
  city: t.city,
  country: t.country,
  available: t.available,
  skills: t.skills,
  skillSlugs: t.skillSlugs,
}

/** One page of the directory, best matches first, available alumni first. */
export async function searchEntries(filters: DiscoveryFilters) {
  const where = conditions(filters)
  const q = searchTerms(filters.q).join(' ')
  const order = [
    ...(q ? [desc(sql`word_similarity(${q}, ${t.searchText})`)] : []),
    desc(t.available),
    desc(t.updatedAt),
    asc(t.handle),
  ]
  const [items, [{ total }]] = await Promise.all([
    db()
      .select(cardColumns)
      .from(t)
      .where(where)
      .orderBy(...order)
      .limit(PAGE_SIZE)
      .offset((filters.page - 1) * PAGE_SIZE),
    db().select({ total: count() }).from(t).where(where),
  ])
  return { items, total }
}

/**
 * Counts per specialization and per cohort. Each count ignores its own
 * filter, so the filter bar shows what choosing another value would give.
 */
export async function facetCounts(filters: DiscoveryFilters) {
  const [fields, batches, [{ total }]] = await Promise.all([
    db()
      .select({ value: t.specialization, total: count() })
      .from(t)
      .where(and(isNotNull(t.specialization), conditions(filters, ['field'])))
      .groupBy(t.specialization)
      .orderBy(desc(count()), asc(t.specialization)),
    db()
      .select({ value: t.batch, total: count() })
      .from(t)
      .where(and(isNotNull(t.batch), conditions(filters, ['batch'])))
      .groupBy(t.batch)
      .orderBy(asc(t.batch)),
    db().select({ total: count() }).from(t),
  ])
  return {
    fields: fields.map(row => ({ value: row.value!, total: row.total })),
    batches: batches.map(row => ({ value: row.value!, total: row.total })),
    all: total,
  }
}

/** Every alumni of the universe, with whether they match the filters. */
export async function universeEntries(filters: DiscoveryFilters) {
  const where = conditions(filters)
  return db()
    .select({
      userId: t.userId,
      handle: t.handle,
      name: t.name,
      headline: t.headline,
      specialization: t.specialization,
      batch: t.batch,
      available: t.available,
      matricule: t.matricule,
      city: t.city,
      country: t.country,
      skills: t.skills,
      openTo: t.openTo,
      projects: t.projects,
      matches: where
        ? sql<boolean>`coalesce(${where}, false)`
        : sql<boolean>`true`,
    })
    .from(t)
    .orderBy(asc(t.userId))
    .limit(2000)
}

/** Profile summary shown in the universe side panel. */
export async function findCards(handles: string[]) {
  if (handles.length === 0) return []
  return db().select(cardColumns).from(t).where(inArray(t.handle, handles))
}

/** Totals shown above the search: alumni, cohorts and countries. */
export async function indexStats() {
  const [row] = await db()
    .select({
      alumni: count(),
      cohorts: sql<number>`count(distinct ${t.batch})`.mapWith(Number),
      countries: sql<number>`count(distinct lower(${t.country}))`.mapWith(
        Number
      ),
    })
    .from(t)
  return row
}

/** Recently updated alumni, available first, for the home page. */
export async function latestCards(limit: number) {
  return db()
    .select(cardColumns)
    .from(t)
    .orderBy(desc(t.available), desc(t.updatedAt), asc(t.handle))
    .limit(limit)
}

/** Every public profile with its last change, for the sitemap. */
export async function sitemapRows(limit = 5000) {
  return db()
    .select({ handle: t.handle, updatedAt: t.updatedAt })
    .from(t)
    .orderBy(asc(t.handle))
    .limit(limit)
}
