import 'server-only'
import { and, count, desc, eq, gt, sql } from 'drizzle-orm'
import { db } from '@/platform/db'
import { appendEvent } from '@/platform/events'
import { MODERATION_EVENTS } from '../domain/events'
import type {
  Report,
  ReportReason,
  ReportStatus,
  ReportTarget,
} from '../domain/report'
import {
  hiddenProfiles,
  moderationActions,
  moderationReports as r,
} from './schema'

export interface NewReport {
  target: ReportTarget
  targetUserId: string
  targetRef: string
  reason: ReportReason
  details: string | null
  reporterFingerprint: string
  reporterUserId: string | null
}

export async function insertReport(report: NewReport) {
  await db().insert(r).values(report)
}

/** Reports from the same person about the same alumni since a date. */
export async function countRecentReports(
  reporterFingerprint: string,
  targetUserId: string,
  since: Date
) {
  const [row] = await db()
    .select({ total: count() })
    .from(r)
    .where(
      and(
        eq(r.reporterFingerprint, reporterFingerprint),
        eq(r.targetUserId, targetUserId),
        gt(r.createdAt, since)
      )
    )
  return row.total
}

export async function openReports(limit = 100): Promise<Report[]> {
  const rows = await db()
    .select({
      id: r.id,
      target: r.target,
      targetUserId: r.targetUserId,
      targetRef: r.targetRef,
      reason: r.reason,
      details: r.details,
      status: r.status,
      createdAt: r.createdAt,
    })
    .from(r)
    .where(eq(r.status, 'open'))
    .orderBy(desc(r.createdAt))
    .limit(limit)
  return rows.map(row => ({
    ...row,
    target: row.target as ReportTarget,
    reason: row.reason as ReportReason,
    status: row.status as ReportStatus,
  }))
}

export async function isHidden(userId: string): Promise<boolean> {
  const rows = await db()
    .select({ userId: hiddenProfiles.userId })
    .from(hiddenProfiles)
    .where(eq(hiddenProfiles.userId, userId))
    .limit(1)
  return rows.length > 0
}

export async function hiddenList(limit = 100) {
  return db()
    .select()
    .from(hiddenProfiles)
    .orderBy(desc(hiddenProfiles.hiddenAt))
    .limit(limit)
}

export async function recentActions(limit = 50) {
  return db()
    .select()
    .from(moderationActions)
    .orderBy(desc(moderationActions.createdAt))
    .limit(limit)
}

/**
 * Hides a profile, closes the open reports about it and logs the
 * decision, in one transaction with the event that updates search.
 */
export async function hide(
  actorId: string,
  userId: string,
  note: string | null,
  reportId: string | null
) {
  await db().transaction(async tx => {
    await tx
      .insert(hiddenProfiles)
      .values({ userId, note, hiddenBy: actorId })
      .onConflictDoUpdate({
        target: hiddenProfiles.userId,
        set: { note, hiddenBy: actorId, hiddenAt: sql`now()` },
      })
    await tx
      .update(r)
      .set({ status: 'resolved', resolvedAt: sql`now()`, resolvedBy: actorId })
      .where(and(eq(r.targetUserId, userId), eq(r.status, 'open')))
    await tx
      .insert(moderationActions)
      .values({ actorId, action: 'hide', targetUserId: userId, reportId, note })
    await appendEvent(tx, {
      type: MODERATION_EVENTS.PROFILE_HIDDEN,
      payload: { userId },
    })
  })
}

export async function restore(
  actorId: string,
  userId: string,
  note: string | null
) {
  return db().transaction(async tx => {
    const rows = await tx
      .delete(hiddenProfiles)
      .where(eq(hiddenProfiles.userId, userId))
      .returning({ userId: hiddenProfiles.userId })
    if (rows.length === 0) return false
    await tx
      .insert(moderationActions)
      .values({ actorId, action: 'restore', targetUserId: userId, note })
    await appendEvent(tx, {
      type: MODERATION_EVENTS.PROFILE_RESTORED,
      payload: { userId },
    })
    return true
  })
}

export async function dismiss(
  actorId: string,
  reportId: string,
  note: string | null
) {
  return db().transaction(async tx => {
    const rows = await tx
      .update(r)
      .set({ status: 'dismissed', resolvedAt: sql`now()`, resolvedBy: actorId })
      .where(and(eq(r.id, reportId), eq(r.status, 'open')))
      .returning({ targetUserId: r.targetUserId })
    if (rows.length === 0) return false
    await tx.insert(moderationActions).values({
      actorId,
      action: 'dismiss',
      targetUserId: rows[0].targetUserId,
      reportId,
      note,
    })
    return true
  })
}
