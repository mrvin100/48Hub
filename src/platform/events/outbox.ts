import 'server-only'
import { and, asc, eq, isNull, lt, notInArray, sql } from 'drizzle-orm'
import type { NeonDatabase } from 'drizzle-orm/neon-serverless'
import { db } from '../db'
import { outboxEvents } from '../db/schema'
import type { DomainEvent, EventHandlers } from './types'

type Executor = Pick<NeonDatabase, 'insert'>

/**
 * Adds an event to the outbox. Pass the transaction of the change that
 * caused it, so both are saved together or not at all.
 */
export async function appendEvent(executor: Executor, event: DomainEvent) {
  await executor
    .insert(outboxEvents)
    .values({ type: event.type, payload: event.payload })
}

/** After this many failures an event is left for a person to look at. */
export const MAX_ATTEMPTS = 10

export interface OutboxRun {
  processed: number
  failed: number
}

/**
 * Hands pending events to their handlers, oldest first. Each event is
 * claimed with FOR UPDATE SKIP LOCKED, so two runs never handle the same
 * event at once. An event whose handlers all succeed is marked processed;
 * a failure is recorded and the event is tried again on the next run.
 */
export async function processOutbox(
  handlers: EventHandlers,
  { limit = 100 }: { limit?: number } = {}
): Promise<OutboxRun> {
  const run: OutboxRun = { processed: 0, failed: 0 }
  // Events that failed in this run wait for the next one.
  const skipped: number[] = []

  for (let i = 0; i < limit; i++) {
    const handled = await db().transaction(async tx => {
      const [event] = await tx
        .select()
        .from(outboxEvents)
        .where(
          and(
            isNull(outboxEvents.processedAt),
            lt(outboxEvents.attempts, MAX_ATTEMPTS),
            skipped.length > 0
              ? notInArray(outboxEvents.id, skipped)
              : undefined
          )
        )
        .orderBy(asc(outboxEvents.id))
        .limit(1)
        .for('update', { skipLocked: true })
      if (!event) return null

      try {
        for (const handler of handlers[event.type] ?? []) {
          await handler({ type: event.type, payload: event.payload })
        }
        await tx
          .update(outboxEvents)
          .set({ processedAt: sql`now()`, attempts: event.attempts + 1 })
          .where(eq(outboxEvents.id, event.id))
        return 'processed' as const
      } catch (error) {
        await tx
          .update(outboxEvents)
          .set({
            attempts: event.attempts + 1,
            lastError: error instanceof Error ? error.message : String(error),
          })
          .where(eq(outboxEvents.id, event.id))
        skipped.push(event.id)
        return 'failed' as const
      }
    })

    if (handled === null) break
    run[handled]++
  }
  return run
}
