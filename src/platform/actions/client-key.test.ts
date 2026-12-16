import { describe, expect, it } from 'vitest'
import { clientKeyFromHeaders } from './client-key'

describe('clientKeyFromHeaders', () => {
  it('takes the first address of x-forwarded-for', () => {
    const headers = new Headers({ 'x-forwarded-for': '203.0.113.7, 10.0.0.1' })
    expect(clientKeyFromHeaders(headers)).toBe('203.0.113.7')
  })

  it('falls back to x-real-ip, then to anonymous', () => {
    expect(
      clientKeyFromHeaders(new Headers({ 'x-real-ip': '198.51.100.2' }))
    ).toBe('198.51.100.2')
    expect(clientKeyFromHeaders(new Headers())).toBe('anonymous')
  })
})
