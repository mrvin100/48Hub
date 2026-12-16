import 'server-only'
import { createHmac } from 'node:crypto'

/**
 * A keyed hash of a value such as an email address or an IP, so abuse can
 * be counted and blocked without storing the value itself. The key comes
 * from ABUSE_HASH_SECRET, or CRON_SECRET when it is not set.
 */
export function fingerprint(
  value: string,
  secret: string = process.env.ABUSE_HASH_SECRET ||
    process.env.CRON_SECRET ||
    'local-development-only'
): string {
  return createHmac('sha256', secret)
    .update(value.trim().toLowerCase())
    .digest('hex')
}
