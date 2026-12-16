/**
 * discovery module.
 *
 * The discovery index (public fields only), search tolerant of accents and
 * typos, the directory and the layout of the talent universe. The index is
 * kept up to date from profile.changed and member.changed events, and
 * rebuilt every night.
 *
 * This file is the only entry point of the module: code outside
 * src/modules/discovery imports from here, never from its internal folder.
 */
export {
  PAGE_SIZE,
  filtersToParams,
  parseFilters,
  type DiscoveryFilters,
} from './internal/domain/filters'
export type {
  UniverseLayout,
  UniverseRegion,
  UniverseStar,
} from './internal/domain/universe'
export { OTHER_REGION } from './internal/domain/universe'
export type { DirectoryCard } from './internal/data/entries'
export { discoveryEventHandlers } from './internal/services'
export {
  getDiscoveryStats,
  getUniverse,
  listFeaturedAlumni,
  listPublicProfilesForSitemap,
  searchDirectory,
} from './internal/queries'
export { runDiscoveryRebuild } from './internal/cron-route'
