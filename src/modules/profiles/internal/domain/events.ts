/**
 * Events the profiles module publishes through the outbox.
 *
 * profile.changed { userId }: a profile was created or saved. What is public
 * on it may have changed.
 */
export const PROFILE_EVENTS = {
  PROFILE_CHANGED: 'profile.changed',
} as const
