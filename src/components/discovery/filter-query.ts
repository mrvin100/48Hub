/**
 * Shared by the discovery pages (server) and the filter bar (client).
 */
/** The filters as they appear in the address. */
export interface FilterState {
  q: string | null
  field: string | null
  batch: string | null
  available: boolean
  open: string | null
  skill: string | null
}

export interface Facet {
  value: string
  total: number
}

export type DiscoveryView = 'directory' | 'universe'

export const PATHS: Record<DiscoveryView, '/alumni' | '/universe'> = {
  directory: '/alumni',
  universe: '/universe',
}

/** Address parameters for a set of filters; page and open profile reset. */
export function filterQuery(filters: FilterState): Record<string, string> {
  const query: Record<string, string> = {}
  if (filters.q) query.q = filters.q
  if (filters.field) query.field = filters.field
  if (filters.batch) query.batch = filters.batch
  if (filters.available) query.available = '1'
  if (filters.open) query.open = filters.open
  if (filters.skill) query.skill = filters.skill
  return query
}
