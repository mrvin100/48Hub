/**
 * The key used to rate-limit anonymous callers: the client IP that the
 * hosting proxy forwards, or "anonymous" when there is none.
 */
export function clientKeyFromHeaders(headers: Pick<Headers, 'get'>): string {
  const forwarded = headers.get('x-forwarded-for')
  const first = forwarded?.split(',')[0]?.trim()
  if (first) return first
  return headers.get('x-real-ip')?.trim() || 'anonymous'
}
