import { describe, expect, it } from 'vitest'
import { isCronRequest } from './cron'

const SECRET = 'a-long-enough-cron-value'
const request = (authorization?: string) =>
  new Request('https://48hub.test/api/cron/x', {
    headers: authorization ? { authorization } : {},
  })

describe('isCronRequest', () => {
  it('accepts the scheduler with the right bearer value', () => {
    expect(isCronRequest(request(`Bearer ${SECRET}`), SECRET)).toBe(true)
  })

  it('refuses a missing or wrong value', () => {
    expect(isCronRequest(request(), SECRET)).toBe(false)
    expect(isCronRequest(request('Bearer nope'), SECRET)).toBe(false)
  })

  it('stays closed without a secret long enough', () => {
    expect(isCronRequest(request('Bearer short'), 'short')).toBe(false)
    expect(isCronRequest(request('Bearer '), undefined)).toBe(false)
  })
})
