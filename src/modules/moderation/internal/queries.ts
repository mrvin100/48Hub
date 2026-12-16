import 'server-only'
import { cache } from 'react'
import {
  hiddenList,
  isHidden,
  openReports,
  recentActions,
} from './data/moderation'
import { defaultReportDeps, fileReport } from './services'

/** True when the K48 team hid this alumni's profile. Read once per request. */
export const isProfileHidden = cache((userId: string) => isHidden(userId))

export const listOpenReports = () => openReports()
export const listHiddenProfiles = () => hiddenList()
export const listRecentDecisions = () => recentActions()

/** Files a report about a profile or a contact request. */
export const reportContent = (report: Parameters<typeof fileReport>[1]) =>
  fileReport(defaultReportDeps(), report)
