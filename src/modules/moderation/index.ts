/**
 * moderation module.
 *
 * Reports about profiles and contact requests, profiles hidden by the K48
 * team, and the log of every moderation decision. Moderation happens after
 * the fact (ADR-04): nothing is reviewed before it is published.
 *
 * This file is the only entry point of the module: code outside
 * src/modules/moderation imports from here, never from its internal folder.
 */
export {
  REPORT_REASONS,
  profileReportInputSchema,
  type Report,
  type ReportReason,
  type ReportTarget,
} from './internal/domain/report'
export { MODERATION_EVENTS } from './internal/domain/events'
export {
  isProfileHidden,
  listHiddenProfiles,
  listOpenReports,
  listRecentDecisions,
  reportContent,
} from './internal/queries'
export {
  dismissReportAction,
  hideProfileAction,
  restoreProfileAction,
} from './internal/actions/decide'
