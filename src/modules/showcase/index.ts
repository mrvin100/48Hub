/**
 * showcase module.
 *
 * Work an alumni links to their profile: public GitHub repositories now,
 * LP48 later. GitHub metadata is a snapshot refreshed every night; the
 * alumni chooses which pieces are shown and in which order.
 *
 * This file is the only entry point of the module: code outside
 * src/modules/showcase imports from here, never from its internal folder.
 */
export {
  MAX_ITEMS,
  type PublicShowcaseItem,
  type ShowcaseItem,
  type ShowcaseSource,
} from './internal/domain/item'
export { SHOWCASE_EVENTS } from './internal/domain/events'
export { SHOWCASE_ERRORS } from './internal/services'
export { findOwnShowcase, findPublicShowcase } from './internal/queries'
export {
  linkRepo,
  moveShowcaseItem,
  removeShowcaseItem,
  setItemVisibility,
} from './internal/actions/manage'
export { runShowcaseSync } from './internal/cron-route'
