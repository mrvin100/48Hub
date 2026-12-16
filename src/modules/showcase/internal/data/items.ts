import 'server-only'
import { and, asc, eq, lt, sql } from 'drizzle-orm'
import { db } from '@/platform/db'
import { appendEvent } from '@/platform/events'
import { SHOWCASE_EVENTS } from '../domain/events'
import type { RepoSnapshot } from '../domain/github'
import type { ShowcaseItem, ShowcaseSource } from '../domain/item'
import { showcaseItems as t } from './schema'

type Row = typeof t.$inferSelect

const toItem = (row: Row): ShowcaseItem => ({
  id: row.id,
  source: row.source as ShowcaseSource,
  url: row.url,
  title: row.title,
  description: row.description,
  language: row.language,
  stars: row.stars,
  topics: row.topics,
  homepage: row.homepage,
  pushedAt: row.pushedAt,
  archived: row.archived,
  visible: row.visible,
  available: row.available,
  position: row.position,
})

const changed = (userId: string) => ({
  type: SHOWCASE_EVENTS.SHOWCASE_CHANGED,
  payload: { userId },
})

export async function itemsOf(userId: string): Promise<ShowcaseItem[]> {
  const rows = await db()
    .select()
    .from(t)
    .where(eq(t.userId, userId))
    .orderBy(asc(t.position), asc(t.createdAt))
  return rows.map(toItem)
}

/** Adds a GitHub repository at the end of the list. False if already linked. */
export async function insertGitHubItem(
  userId: string,
  repo: RepoSnapshot
): Promise<boolean> {
  return db().transaction(async tx => {
    const [{ next }] = await tx
      .select({ next: sql<number>`coalesce(max(${t.position}) + 1, 0)` })
      .from(t)
      .where(eq(t.userId, userId))
    const inserted = await tx
      .insert(t)
      .values({
        userId,
        source: 'github',
        externalKey: repo.key,
        url: repo.url,
        title: repo.title,
        description: repo.description,
        language: repo.language,
        stars: repo.stars,
        topics: repo.topics,
        homepage: repo.homepage,
        pushedAt: repo.pushedAt,
        archived: repo.archived,
        position: Number(next),
      })
      .onConflictDoNothing()
      .returning({ id: t.id })
    if (inserted.length === 0) return false
    await appendEvent(tx, changed(userId))
    return true
  })
}

export async function setVisible(userId: string, id: string, visible: boolean) {
  return db().transaction(async tx => {
    const rows = await tx
      .update(t)
      .set({ visible })
      .where(and(eq(t.id, id), eq(t.userId, userId)))
      .returning({ id: t.id })
    if (rows.length > 0) await appendEvent(tx, changed(userId))
    return rows.length > 0
  })
}

/** Saves a new order, given every item id of the alumni in that order. */
export async function reorder(userId: string, ids: string[]) {
  await db().transaction(async tx => {
    for (const [position, id] of ids.entries()) {
      await tx
        .update(t)
        .set({ position })
        .where(and(eq(t.id, id), eq(t.userId, userId)))
    }
    await appendEvent(tx, changed(userId))
  })
}

export async function deleteItem(userId: string, id: string) {
  return db().transaction(async tx => {
    const rows = await tx
      .delete(t)
      .where(and(eq(t.id, id), eq(t.userId, userId)))
      .returning({ id: t.id })
    if (rows.length > 0) await appendEvent(tx, changed(userId))
    return rows.length > 0
  })
}

/** GitHub items not refreshed since the given date, oldest first. */
export async function staleGitHubItems(olderThan: Date, limit: number) {
  return db()
    .select({ id: t.id, userId: t.userId, url: t.url })
    .from(t)
    .where(and(eq(t.source, 'github'), lt(t.syncedAt, olderThan)))
    .orderBy(asc(t.syncedAt))
    .limit(limit)
}

/** Stores a fresh snapshot, or marks the repository as gone. */
export async function applySync(
  item: { id: string; userId: string },
  repo: RepoSnapshot | null
) {
  await db().transaction(async tx => {
    await tx
      .update(t)
      .set(
        repo
          ? {
              url: repo.url,
              title: repo.title,
              description: repo.description,
              language: repo.language,
              stars: repo.stars,
              topics: repo.topics,
              homepage: repo.homepage,
              pushedAt: repo.pushedAt,
              archived: repo.archived,
              available: true,
              syncedAt: sql`now()`,
            }
          : { available: false, syncedAt: sql`now()` }
      )
      .where(eq(t.id, item.id))
    await appendEvent(tx, changed(item.userId))
  })
}
