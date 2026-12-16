import { describe, expect, it } from 'vitest'
import { createMemoryRateLimiter } from './rate-limit'

describe('createMemoryRateLimiter', () => {
  const rule = { limit: 2, windowMs: 1000 }

  it('allows calls up to the limit within one window', () => {
    let now = 0
    const limiter = createMemoryRateLimiter(() => now)

    expect(limiter.consume('a', rule)).toBe(true)
    expect(limiter.consume('a', rule)).toBe(true)
    expect(limiter.consume('a', rule)).toBe(false)

    now = 999
    expect(limiter.consume('a', rule)).toBe(false)
  })

  it('starts a new window once the previous one is over', () => {
    let now = 0
    const limiter = createMemoryRateLimiter(() => now)
    limiter.consume('a', rule)
    limiter.consume('a', rule)

    now = 1000
    expect(limiter.consume('a', rule)).toBe(true)
  })

  it('counts each key on its own', () => {
    const limiter = createMemoryRateLimiter(() => 0)
    limiter.consume('a', rule)
    limiter.consume('a', rule)

    expect(limiter.consume('b', rule)).toBe(true)
  })
})
