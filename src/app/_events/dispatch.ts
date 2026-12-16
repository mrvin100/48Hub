import 'server-only'
import { after } from 'next/server'
import { contactEventHandlers } from '@/modules/contact'
import { discoveryEventHandlers } from '@/modules/discovery'
import { processOutbox, type EventHandlers } from '@/platform/events'

/**
 * Who listens to which event. Modules publish events into the outbox; this
 * is the one place that wires them to the modules that react.
 */
export function eventHandlers(): EventHandlers {
  const merged: EventHandlers = {}
  for (const handlers of [discoveryEventHandlers(), contactEventHandlers()]) {
    for (const [type, list] of Object.entries(handlers)) {
      merged[type] = [...(merged[type] ?? []), ...list]
    }
  }
  return merged
}

/**
 * Hands pending events to their handlers once the response is sent, so a
 * change shows up in search within seconds. Anything that fails stays in
 * the outbox for the nightly job.
 */
export function dispatchEventsAfterResponse() {
  after(async () => {
    try {
      await processOutbox(eventHandlers(), { limit: 20 })
    } catch (error) {
      console.error('[events] dispatch failed', error)
    }
  })
}
