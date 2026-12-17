import type { Metadata } from 'next'
import { getTranslations } from 'next-intl/server'
import {
  canManageModerators,
  getMemberIdentity,
  listModerators,
  requireModerator,
} from '@/modules/identity'
import {
  listHiddenProfiles,
  listOpenReports,
  listRecentDecisions,
} from '@/modules/moderation'
import { findProfileHandle } from '@/modules/profiles'
import {
  dismissReport,
  grantModerator,
  hideAndPublish,
  restoreAndPublish,
  revokeModerator,
} from './actions'
import { TeamManager } from './team-manager'
import { ModerationBoard } from './moderation-board'

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations('Moderation')
  return { title: t('title'), robots: { index: false, follow: false } }
}

export default async function ModerationPage() {
  const actor = await requireModerator('/moderation')
  const admin = canManageModerators(actor.roles)
  const [t, reports, hidden, decisions] = await Promise.all([
    getTranslations('Moderation'),
    listOpenReports(),
    listHiddenProfiles(),
    listRecentDecisions(),
  ])
  const moderators = admin ? await listModerators() : []

  // Names come from 48ID; handles from profiles. Read each member once.
  const userIds = [
    ...new Set([
      ...reports.map(report => report.targetUserId),
      ...hidden.map(row => row.userId),
      ...decisions.flatMap(row => [row.targetUserId, row.actorId]),
    ]),
  ]
  const members = new Map(
    await Promise.all(
      userIds.map(async userId => {
        const [identity, handle] = await Promise.all([
          getMemberIdentity(userId),
          findProfileHandle(userId),
        ])
        return [
          userId,
          {
            name: identity?.name || identity?.matricule || null,
            handle,
          },
        ] as const
      })
    )
  )
  const member = (userId: string) =>
    members.get(userId) ?? { name: null, handle: null }

  return (
    <main id="main" className="hub-dot-grid min-h-screen px-4 py-24">
      <div className="mx-auto max-w-4xl">
        <h1 className="text-3xl font-bold tracking-tight">{t('title')}</h1>
        <p className="text-muted-foreground mt-2 max-w-2xl">{t('intro')}</p>
        <ModerationBoard
          reports={reports.map(report => ({
            id: report.id,
            target: report.target,
            targetUserId: report.targetUserId,
            targetRef: report.targetRef,
            reason: report.reason,
            details: report.details,
            createdAt: report.createdAt.toISOString(),
            member: member(report.targetUserId),
          }))}
          hidden={hidden.map(row => ({
            userId: row.userId,
            note: row.note,
            hiddenAt: row.hiddenAt.toISOString(),
            member: member(row.userId),
          }))}
          decisions={decisions.map(row => ({
            id: row.id,
            action: row.action,
            note: row.note,
            createdAt: row.createdAt.toISOString(),
            member: member(row.targetUserId),
            actor: member(row.actorId),
          }))}
          actions={{
            hide: hideAndPublish,
            restore: restoreAndPublish,
            dismiss: dismissReport,
          }}
        />
        {admin && (
          <div className="mt-10">
            <TeamManager
              moderators={moderators.map(moderator => ({
                ...moderator,
                grantedAt: moderator.grantedAt.toISOString(),
              }))}
              actions={{ grant: grantModerator, revoke: revokeModerator }}
            />
          </div>
        )}
      </div>
    </main>
  )
}
