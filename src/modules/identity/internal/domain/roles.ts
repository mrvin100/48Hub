/** Roles that 48ID puts in its tokens, without the Spring ROLE_ prefix. */
export type FortyEightIdRole = 'ADMIN' | 'OPERATOR' | 'STUDENT' | string

/** Roles that only exist in 48hub. */
export const HUB_ROLES = ['MODERATOR'] as const
export type HubRole = (typeof HUB_ROLES)[number]

/**
 * 48ID sends roles as one comma-separated claim, such as
 * "ROLE_ADMIN,ROLE_STUDENT". This returns ["ADMIN", "STUDENT"].
 */
export function parseRoleClaim(claim: unknown): FortyEightIdRole[] {
  const values = Array.isArray(claim)
    ? claim
    : typeof claim === 'string'
      ? claim.split(',')
      : []
  return [
    ...new Set(
      values
        .map(value =>
          String(value)
            .trim()
            .replace(/^ROLE_/, '')
        )
        .filter(Boolean)
    ),
  ]
}

/** A 48ID admin can moderate 48hub without a separate grant. */
export function canModerate(roles: readonly string[]): boolean {
  return roles.includes('ADMIN') || roles.includes('MODERATOR')
}

/** Only a 48ID admin chooses who moderates 48hub. */
export function canManageModerators(roles: readonly string[]): boolean {
  return roles.includes('ADMIN')
}
