/**
 * Events the showcase module publishes through the outbox.
 *
 * showcase.changed { userId }: work was linked, hidden, moved, removed or
 * refreshed by the sync. What is public on the profile may have changed.
 */
export const SHOWCASE_EVENTS = {
  SHOWCASE_CHANGED: 'showcase.changed',
} as const
