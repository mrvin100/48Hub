import 'server-only'
import { timingSafeEqual } from 'node:crypto'

/**
 * True when a request comes from the scheduler: it must send
 * `Authorization: Bearer <CRON_SECRET>`. Without CRON_SECRET (16 characters
 * or more) every scheduled route stays closed.
 */
export function isCronRequest(
  request: Request,
  secret: string | undefined = process.env.CRON_SECRET
): boolean {
  if (!secret || secret.length < 16) return false
  const given = new TextEncoder().encode(
    request.headers.get('authorization') ?? ''
  )
  const expected = new TextEncoder().encode(`Bearer ${secret}`)
  return given.length === expected.length && timingSafeEqual(given, expected)
}
