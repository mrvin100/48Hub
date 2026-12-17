import 'server-only'
import { and, count, desc, eq, gt, lt, ne, sql } from 'drizzle-orm'
import { db } from '@/platform/db'
import { appendEvent } from '@/platform/events'
import { CONTACT_EVENTS } from '../domain/events'
import type {
  ContactKind,
  ContactRequest,
  ContactStatus,
} from '../domain/request'
import { contactBlocks, contactRequests as t } from './schema'

export interface NewRequest {
  recipientId: string
  senderName: string
  senderEmail: string
  organization: string | null
  kind: ContactKind
  message: string
  senderFingerprint: string
  clientFingerprint: string
}

export async function insertRequest(request: NewRequest) {
  await db().transaction(async tx => {
    const [row] = await tx.insert(t).values(request).returning({ id: t.id })
    await appendEvent(tx, {
      type: CONTACT_EVENTS.CONTACT_REQUESTED,
      payload: { requestId: row.id, recipientId: request.recipientId },
    })
  })
}

export async function isBlocked(senderFingerprint: string) {
  const rows = await db()
    .select({ fp: contactBlocks.senderFingerprint })
    .from(contactBlocks)
    .where(eq(contactBlocks.senderFingerprint, senderFingerprint))
    .limit(1)
  return rows.length > 0
}

/** How many requests a sender, a connection and the same pair made lately. */
export async function recentCounts(args: {
  senderFingerprint: string
  clientFingerprint: string
  recipientId: string
  dayAgo: Date
  pairSince: Date
}) {
  const total = (where: ReturnType<typeof and>) =>
    db()
      .select({ total: count() })
      .from(t)
      .where(where)
      .then(([row]) => row.total)
  const [perSender, perClient, samePair] = await Promise.all([
    total(
      and(
        eq(t.senderFingerprint, args.senderFingerprint),
        gt(t.createdAt, args.dayAgo)
      )
    ),
    total(
      and(
        eq(t.clientFingerprint, args.clientFingerprint),
        gt(t.createdAt, args.dayAgo)
      )
    ),
    total(
      and(
        eq(t.senderFingerprint, args.senderFingerprint),
        eq(t.recipientId, args.recipientId),
        gt(t.createdAt, args.pairSince)
      )
    ),
  ])
  return { perSender, perClient, samePair }
}

const requestColumns = {
  id: t.id,
  senderName: t.senderName,
  senderEmail: t.senderEmail,
  organization: t.organization,
  kind: t.kind,
  message: t.message,
  status: t.status,
  createdAt: t.createdAt,
}

/** The alumni's inbox, newest first; spam is left out. */
export async function inboxOf(recipientId: string): Promise<ContactRequest[]> {
  const rows = await db()
    .select(requestColumns)
    .from(t)
    .where(and(eq(t.recipientId, recipientId), ne(t.status, 'spam')))
    .orderBy(desc(t.createdAt))
    .limit(200)
  return rows.map(row => ({
    ...row,
    kind: row.kind as ContactKind,
    status: row.status as ContactStatus,
  }))
}

export async function countNew(recipientId: string) {
  const [row] = await db()
    .select({ total: count() })
    .from(t)
    .where(and(eq(t.recipientId, recipientId), eq(t.status, 'new')))
  return row.total
}

export async function findForNotification(requestId: string) {
  const rows = await db()
    .select({
      recipientId: t.recipientId,
      senderName: t.senderName,
      organization: t.organization,
      kind: t.kind,
      status: t.status,
    })
    .from(t)
    .where(eq(t.id, requestId))
    .limit(1)
  return rows[0] ?? null
}

/** Changes the status of one of the alumni's requests. */
export async function setStatus(
  recipientId: string,
  id: string,
  status: Exclude<ContactStatus, 'new'>
) {
  const rows = await db()
    .update(t)
    .set({
      status,
      ...(status === 'read'
        ? { readAt: sql`coalesce(${t.readAt}, now())` }
        : {}),
    })
    .where(and(eq(t.id, id), eq(t.recipientId, recipientId)))
    .returning({ senderFingerprint: t.senderFingerprint })
  return rows[0] ?? null
}

/** Marks a request as spam and blocks its sender for every alumni. */
export async function markSpam(recipientId: string, id: string) {
  return db().transaction(async tx => {
    const rows = await tx
      .update(t)
      .set({ status: 'spam' })
      .where(and(eq(t.id, id), eq(t.recipientId, recipientId)))
      .returning({ senderFingerprint: t.senderFingerprint })
    if (rows.length === 0) return false
    await tx
      .insert(contactBlocks)
      .values({ senderFingerprint: rows[0].senderFingerprint })
      .onConflictDoNothing()
    return true
  })
}

/** Deletes requests received before this date; returns how many. */
export async function deleteRequestsBefore(before: Date) {
  const rows = await db()
    .delete(t)
    .where(lt(t.createdAt, before))
    .returning({ id: t.id })
  return rows.length
}
