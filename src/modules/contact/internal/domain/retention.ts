/** Contact requests are kept this many months, then deleted. */
export const RETENTION_MONTHS = 12

/** The date before which requests are deleted. */
export function retentionCutoff(now: Date, months = RETENTION_MONTHS): Date {
  const cutoff = new Date(now)
  cutoff.setUTCMonth(cutoff.getUTCMonth() - months)
  return cutoff
}
