/**
 * Events the identity module publishes through the outbox.
 *
 * member.changed { userId }: the local copy of a member's 48ID identity was
 * written, at sign-in or by the nightly sync. Their name, cohort or status
 * may have changed, such as a suspension in 48ID.
 */
export const IDENTITY_EVENTS = {
  MEMBER_CHANGED: 'member.changed',
} as const
