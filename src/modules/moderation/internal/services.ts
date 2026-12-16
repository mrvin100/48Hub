import 'server-only'
import { AppError, ERROR_CODES } from '@/platform/actions'
import { fingerprint } from '@/platform/fingerprint'
import type { ReportReason, ReportTarget } from './domain/report'
import {
  countRecentReports,
  dismiss,
  hide,
  insertReport,
  restore,
  type NewReport,
} from './data/moderation'

export interface ReportDeps {
  countRecent: (
    fp: string,
    targetUserId: string,
    since: Date
  ) => Promise<number>
  insert: (report: NewReport) => Promise<void>
  fingerprint: (value: string) => string
}

export const defaultReportDeps = (): ReportDeps => ({
  countRecent: countRecentReports,
  insert: insertReport,
  fingerprint: value => fingerprint(value),
})

/** One report per person and alumni per day is enough to reach the team. */
export const REPORTS_PER_DAY = 1

/**
 * Files a report. The reporter is identified by a keyed hash of their
 * account or IP, never stored as such. A repeated report within a day is
 * accepted without being stored again, so it tells a bot nothing.
 */
export async function fileReport(
  deps: ReportDeps,
  report: {
    target: ReportTarget
    targetUserId: string
    targetRef: string
    reason: ReportReason
    details: string | null
    reporter: { userId: string | null; clientKey: string }
  }
): Promise<{ received: true }> {
  const reporterFingerprint = deps.fingerprint(
    report.reporter.userId ?? `ip:${report.reporter.clientKey}`
  )
  const since = new Date(Date.now() - 24 * 60 * 60 * 1000)
  const recent = await deps.countRecent(
    reporterFingerprint,
    report.targetUserId,
    since
  )
  if (recent < REPORTS_PER_DAY) {
    await deps.insert({
      target: report.target,
      targetUserId: report.targetUserId,
      targetRef: report.targetRef,
      reason: report.reason,
      details: report.details,
      reporterFingerprint,
      reporterUserId: report.reporter.userId,
    })
  }
  return { received: true }
}

export async function hideProfile(
  actorId: string,
  userId: string,
  note: string | null,
  reportId: string | null
) {
  await hide(actorId, userId, note, reportId)
}

export async function restoreProfile(
  actorId: string,
  userId: string,
  note: string | null
) {
  if (!(await restore(actorId, userId, note))) {
    throw new AppError(ERROR_CODES.NOT_FOUND, 'This profile is not hidden')
  }
}

export async function dismissReport(
  actorId: string,
  reportId: string,
  note: string | null
) {
  if (!(await dismiss(actorId, reportId, note))) {
    throw new AppError(ERROR_CODES.NOT_FOUND, 'This report is not open')
  }
}
