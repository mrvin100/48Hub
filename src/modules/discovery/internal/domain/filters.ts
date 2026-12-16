import { z } from 'zod'

/** Lowercase, without accents, single spaces: how text is compared. */
export function fold(value: string): string {
  return value
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/\s+/g, ' ')
    .trim()
}

/** Search words, accents and case ignored. At most five are used. */
export function searchTerms(q: string | null): string[] {
  if (!q) return []
  return [
    ...new Set(
      fold(q)
        .split(' ')
        .filter(word => word.length >= 2)
    ),
  ].slice(0, 5)
}

const single = (max: number) =>
  z.preprocess(
    value => (Array.isArray(value) ? value[0] : value),
    z
      .string()
      .trim()
      .max(max)
      .transform(value => (value === '' ? null : value))
      .nullable()
      .catch(null)
      .default(null)
  )

/**
 * Filters of the directory and the universe, read from the address so a
 * search can be shared. Anything unreadable is ignored rather than refused:
 * a hand-edited link still opens.
 *
 * Parameter names are English, like routes: q, field, batch, available,
 * open, skill, page.
 */
export const discoveryFiltersSchema = z.object({
  q: single(80),
  /** A 48ID specialization, as 48ID spells it. */
  field: single(80),
  batch: single(20),
  available: z.preprocess(
    value => (Array.isArray(value) ? value[0] : value) === '1',
    z.boolean()
  ),
  /** One of the profiles' "open to" values. */
  open: single(30),
  /** A skill slug, such as "nodejs". */
  skill: single(40),
  page: z.preprocess(
    value => Number(Array.isArray(value) ? value[0] : value),
    z.number().int().min(1).max(500).catch(1)
  ),
})

export type DiscoveryFilters = z.output<typeof discoveryFiltersSchema>

export function parseFilters(
  params: Record<string, string | string[] | undefined>
): DiscoveryFilters {
  return discoveryFiltersSchema.parse(params)
}

/** The same filters as address parameters, without the empty ones. */
export function filtersToParams(
  filters: Partial<DiscoveryFilters>
): URLSearchParams {
  const params = new URLSearchParams()
  if (filters.q) params.set('q', filters.q)
  if (filters.field) params.set('field', filters.field)
  if (filters.batch) params.set('batch', filters.batch)
  if (filters.available) params.set('available', '1')
  if (filters.open) params.set('open', filters.open)
  if (filters.skill) params.set('skill', filters.skill)
  if (filters.page && filters.page > 1) params.set('page', String(filters.page))
  return params
}

export const PAGE_SIZE = 24
