/**
 * Hosts served by Neon's serverless driver. Vercel Postgres runs on Neon.
 */
const NEON_HOST_SUFFIXES = ['.neon.tech', '.vercel-storage.com']

/**
 * True when the database at this URL should be reached with Neon's
 * serverless driver, false for any other Postgres.
 */
export function usesNeonDriver(connectionString: string): boolean {
  let hostname: string
  try {
    hostname = new URL(connectionString).hostname
  } catch {
    return false
  }
  return NEON_HOST_SUFFIXES.some(suffix => hostname.endsWith(suffix))
}
