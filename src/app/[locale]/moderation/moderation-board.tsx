'use client'

import { useState, useTransition } from 'react'
import { useFormatter, useTranslations } from 'next-intl'
import { EyeOff, RotateCcw, X } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Link, useRouter } from '@/i18n/routing'
import type { ActionResult } from '@/platform/actions'

interface Member {
  name: string | null
  handle: string | null
}

interface ReportItem {
  id: string
  target: string
  targetUserId: string
  targetRef: string
  reason: string
  details: string | null
  createdAt: string
  member: Member
}

interface HiddenItem {
  userId: string
  note: string | null
  hiddenAt: string
  member: Member
}

interface DecisionItem {
  id: string
  action: string
  note: string | null
  createdAt: string
  member: Member
  actor: Member
}

type Action = (input: unknown) => Promise<ActionResult<unknown>>

export function ModerationBoard({
  reports,
  hidden,
  decisions,
  actions,
}: {
  reports: ReportItem[]
  hidden: HiddenItem[]
  decisions: DecisionItem[]
  /** The moderation Server Actions, passed by the page. */
  actions: { hide: Action; restore: Action; dismiss: Action }
}) {
  const t = useTranslations('Moderation')
  const format = useFormatter()
  const router = useRouter()
  const [notes, setNotes] = useState<Record<string, string>>({})
  const [failed, setFailed] = useState(false)
  const [pending, startTransition] = useTransition()

  const run = (action: Action, input: Record<string, unknown>) =>
    startTransition(async () => {
      setFailed(false)
      const result = await action(input)
      if (result.ok) router.refresh()
      else setFailed(true)
    })

  const date = (value: string) =>
    format.dateTime(new Date(value), {
      dateStyle: 'medium',
      timeStyle: 'short',
    })

  const who = (member: Member, fallback: string) =>
    member.handle ? (
      <Link
        href={`/alumni/${member.handle}`}
        className="font-medium underline-offset-4 hover:underline"
      >
        {member.name ?? member.handle}
      </Link>
    ) : (
      <span className="font-medium">{member.name ?? fallback}</span>
    )

  const noteField = (key: string) => (
    <Input
      value={notes[key] ?? ''}
      onChange={e =>
        setNotes(current => ({ ...current, [key]: e.target.value }))
      }
      placeholder={t('notePlaceholder')}
      aria-label={t('note')}
      maxLength={500}
      className="h-8 max-w-xs text-sm"
    />
  )

  return (
    <div className="mt-10 space-y-10">
      {failed && (
        <p role="alert" className="text-destructive text-sm">
          {t('failed')}
        </p>
      )}

      <Section title={t('reportsTitle', { count: reports.length })}>
        {reports.length === 0 ? (
          <Empty>{t('reportsEmpty')}</Empty>
        ) : (
          <ul className="space-y-3">
            {reports.map(report => (
              <li
                key={report.id}
                className="border-border bg-background/90 space-y-3 rounded-lg border border-dashed p-4"
              >
                <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-sm">
                  <span className="bg-muted rounded-sm px-1.5 py-0.5 font-mono text-[10px] uppercase">
                    {t(`targets.${report.target}`)}
                  </span>
                  {who(report.member, report.targetRef)}
                  <span className="border-border rounded-sm border px-1.5 py-0.5 font-mono text-[10px] uppercase">
                    {t(`reasons.${report.reason}`)}
                  </span>
                  <span className="text-muted-foreground ml-auto font-mono text-xs">
                    {date(report.createdAt)}
                  </span>
                </div>
                {report.details && (
                  <p className="text-sm whitespace-pre-line">
                    {report.details}
                  </p>
                )}
                <div className="flex flex-wrap items-center gap-2">
                  {noteField(report.id)}
                  <Button
                    size="sm"
                    variant="destructive"
                    disabled={pending}
                    onClick={() =>
                      run(actions.hide, {
                        userId: report.targetUserId,
                        reportId: report.id,
                        note: notes[report.id] ?? '',
                      })
                    }
                  >
                    <EyeOff className="h-4 w-4" aria-hidden="true" />
                    {t('hide')}
                  </Button>
                  <Button
                    size="sm"
                    variant="outline"
                    disabled={pending}
                    onClick={() =>
                      run(actions.dismiss, {
                        reportId: report.id,
                        note: notes[report.id] ?? '',
                      })
                    }
                  >
                    <X className="h-4 w-4" aria-hidden="true" />
                    {t('dismiss')}
                  </Button>
                </div>
              </li>
            ))}
          </ul>
        )}
      </Section>

      <Section title={t('hiddenTitle', { count: hidden.length })}>
        {hidden.length === 0 ? (
          <Empty>{t('hiddenEmpty')}</Empty>
        ) : (
          <ul className="space-y-3">
            {hidden.map(row => (
              <li
                key={row.userId}
                className="border-border bg-background/90 flex flex-wrap items-center gap-3 rounded-lg border border-dashed p-4 text-sm"
              >
                <span className="font-medium">
                  {row.member.name ?? row.member.handle ?? t('unknown')}
                </span>
                <span className="text-muted-foreground font-mono text-xs">
                  {t('hiddenOn', { date: date(row.hiddenAt) })}
                </span>
                {row.note && (
                  <span className="text-muted-foreground w-full">
                    {row.note}
                  </span>
                )}
                <div className="flex w-full flex-wrap items-center gap-2">
                  {noteField(`restore-${row.userId}`)}
                  <Button
                    size="sm"
                    variant="outline"
                    disabled={pending}
                    onClick={() =>
                      run(actions.restore, {
                        userId: row.userId,
                        note: notes[`restore-${row.userId}`] ?? '',
                      })
                    }
                  >
                    <RotateCcw className="h-4 w-4" aria-hidden="true" />
                    {t('restore')}
                  </Button>
                </div>
              </li>
            ))}
          </ul>
        )}
      </Section>

      <Section title={t('decisionsTitle')}>
        {decisions.length === 0 ? (
          <Empty>{t('decisionsEmpty')}</Empty>
        ) : (
          <ul className="divide-border border-border bg-background/90 divide-y divide-dashed rounded-lg border border-dashed text-sm">
            {decisions.map(row => (
              <li key={row.id} className="flex flex-wrap gap-x-3 gap-y-1 p-3">
                <span className="font-mono text-xs uppercase">
                  {t(`decisions.${row.action}`)}
                </span>
                <span>
                  {row.member.name ?? row.member.handle ?? t('unknown')}
                </span>
                <span className="text-muted-foreground">
                  {t('by', { name: row.actor.name ?? t('unknown') })}
                </span>
                {row.note && (
                  <span className="text-muted-foreground w-full">
                    {row.note}
                  </span>
                )}
                <span className="text-muted-foreground ml-auto font-mono text-xs">
                  {date(row.createdAt)}
                </span>
              </li>
            ))}
          </ul>
        )}
      </Section>
    </div>
  )
}

function Section({
  title,
  children,
}: {
  title: string
  children: React.ReactNode
}) {
  return (
    <section>
      <h2 className="text-muted-foreground mb-4 font-mono text-xs tracking-widest uppercase">
        {title}
      </h2>
      {children}
    </section>
  )
}

function Empty({ children }: { children: React.ReactNode }) {
  return (
    <p className="border-border bg-background/85 rounded-lg border border-dashed p-6 text-sm">
      {children}
    </p>
  )
}
