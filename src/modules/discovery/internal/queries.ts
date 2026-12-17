import 'server-only'
import { cache } from 'react'
import { layoutUniverse } from './domain/universe'
import type { DiscoveryFilters } from './domain/filters'
import {
  facetCounts,
  indexStats,
  latestCards,
  searchEntries,
  sitemapRows,
  universeEntries,
} from './data/entries'

/** One page of the directory, with the counts the filter bar needs. */
export async function searchDirectory(filters: DiscoveryFilters) {
  const [page, facets] = await Promise.all([
    searchEntries(filters),
    facetCounts(filters),
  ])
  return { ...page, facets }
}

/** The universe for these filters: regions, stars and cohort links. */
export async function getUniverse(filters: DiscoveryFilters) {
  const [entries, facets] = await Promise.all([
    universeEntries(filters),
    facetCounts(filters),
  ])
  const layout = layoutUniverse(entries)
  const matching = entries.filter(entry => entry.matches).length
  return { ...layout, facets, matching, total: entries.length }
}

/** Alumni, cohorts and countries in the index, read once per request. */
export const getDiscoveryStats = cache(() => indexStats())

/** A few recently updated alumni for the home page. */
export const listFeaturedAlumni = (limit = 6) => latestCards(limit)

/** Public profiles and their last change, for the sitemap. */
export const listPublicProfilesForSitemap = () => sitemapRows()
