/**
 * Events the moderation module publishes through the outbox.
 *
 * profile.hidden { userId } and profile.restored { userId }: the K48 team
 * hid a profile, or showed it again. Search and the universe follow.
 */
export const MODERATION_EVENTS = {
  PROFILE_HIDDEN: 'profile.hidden',
  PROFILE_RESTORED: 'profile.restored',
} as const
