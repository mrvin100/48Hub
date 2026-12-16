export interface RateLimitRule {
  /** How many calls are allowed in one window. */
  limit: number
  /** Length of the window in milliseconds. */
  windowMs: number
}

export interface RateLimiter {
  /** Records one call for the key and says whether it is allowed. */
  consume(key: string, rule: RateLimitRule): boolean
}

/**
 * A fixed-window limiter kept in the memory of one server instance.
 *
 * It slows down a single client hammering one instance, which is enough while
 * 48hub runs on few instances. Sprint S5 (contact relay) replaces it with a
 * limiter backed by a shared store, behind the same interface.
 */
export function createMemoryRateLimiter(now: () => number = Date.now) {
  const windows = new Map<string, { start: number; count: number }>()

  const limiter: RateLimiter = {
    consume(key, rule) {
      const t = now()
      const current = windows.get(key)
      if (!current || t - current.start >= rule.windowMs) {
        windows.set(key, { start: t, count: 1 })
        return true
      }
      current.count += 1
      return current.count <= rule.limit
    },
  }
  return limiter
}
