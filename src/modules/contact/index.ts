/**
 * contact module.
 *
 * Contact requests through the 48hub relay (ADR-03): a visitor writes to
 * an alumni without ever seeing their email, the alumni reads the request
 * in 48hub and decides whether to answer. Abuse is limited by keyed
 * fingerprints, daily limits and a spam block list.
 *
 * This file is the only entry point of the module: code outside
 * src/modules/contact imports from here, never from its internal folder.
 */
export {
  CONTACT_KINDS,
  MIN_FILL_MS,
  type ContactKind,
  type ContactRequest,
  type ContactStatus,
} from './internal/domain/request'
export { CONTACT_EVENTS } from './internal/domain/events'
export { contactEventHandlers } from './internal/services'
export { countNewRequests, findInbox } from './internal/queries'
export {
  archiveRequest,
  markRequestRead,
  reportRequestAsSpam,
  sendContact,
} from './internal/actions/contact'
export { RETENTION_MONTHS } from './internal/domain/retention'
export { runContactRetention } from './internal/cron-route'
