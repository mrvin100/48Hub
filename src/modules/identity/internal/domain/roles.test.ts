import { describe, expect, it } from 'vitest'
import { canModerate, parseRoleClaim } from './roles'

describe('parseRoleClaim', () => {
  it('splits the comma-separated claim and drops the ROLE_ prefix', () => {
    expect(parseRoleClaim('ROLE_ADMIN,ROLE_STUDENT')).toEqual([
      'ADMIN',
      'STUDENT',
    ])
  })

  it('accepts an array, removes blanks and duplicates', () => {
    expect(parseRoleClaim(['ROLE_STUDENT', ' STUDENT ', ''])).toEqual([
      'STUDENT',
    ])
  })

  it('returns no roles for a missing or odd claim', () => {
    expect(parseRoleClaim(undefined)).toEqual([])
    expect(parseRoleClaim(42)).toEqual([])
  })
})

describe('canModerate', () => {
  it('lets 48ID admins and 48hub moderators moderate', () => {
    expect(canModerate(['ADMIN'])).toBe(true)
    expect(canModerate(['STUDENT', 'MODERATOR'])).toBe(true)
    expect(canModerate(['STUDENT', 'OPERATOR'])).toBe(false)
  })
})
