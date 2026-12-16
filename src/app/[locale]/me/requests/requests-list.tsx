'use client'

import { useState, useTransition } from 'react'
import { useFormatter, useTranslations } from 'next-intl'
import { Archive, Mail, ShieldAlert } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { cn } from '@/lib/utils'
import type { ActionResult } from '@/platform/actions'

interface Item {
  id: string
  senderName: string
  senderEmail: string
  organization: string | null
  kind: string
  message: string
  status: string
  createdAt: string
}

type Action = (input: unknown) => Promise<ActionResult<unknown>>

export function RequestsList({
  initial,
  actions,
}: {
  initial: Item[]
  /** The contact module's Server Actions, passed by the page. */
  actions: { read: Action; archive: Action; spam: Action }
}) {
  const t = useTranslations('Requests')
  const format = useFormatter()
  const [items, setItems] = useState(initial)
  const [showArchived, setShowArchived] = useState(false)
  const [failed, setFailed] = useState(false)
  const [pending, startTransition] = useTransition()

  const run = (
    action: Action,
    id: string,
    apply: (item: Item) => Item | null
  ) =>
    startTransition(async () => {
      setFailed(false)
      const result = await action({ id })
      if (!result.ok) return setFailed(true)
      setItems(current =>
        current.flatMap(item => {
          if (item.id !== id) return [item]
          const next = apply(item)
          return next ? [next] : []
        })
      )
    })

  const open = (item: Item) => {
    if (item.status === 'new')
      run(actions.read, item.id, current => ({ ...current, status: 'read' }))
  }

  const visible = items.filter(item =>
    showArchived ? item.status === 'archived' : item.status !== 'archived'
  )
  const archivedCount = items.filter(item => item.status === 'archived').length

  return (
    <div className="mt-8 space-y-4">
      <div className="flex items-center justify-between gap-4">
        <p className="text-muted-foreground font-mono text-xs">
          {t('count', { count: visible.length })}
        </p>
        {(archivedCount > 0 || showArchived) && (
          <button
            type="button"
            onClick={() => setShowArchived(value => !value)}
            className="font-mono text-xs underline underline-offset-4"
          >
            {showArchived
              ? t('showInbox')
              : t('showArchived', { count: archivedCount })}
          </button>
        )}
      </div>

      {failed && (
        <p role="alert" className="text-destructive text-sm">
          {t('failed')}
        </p>
      )}

      {visible.length === 0 && (
        <p className="border-border bg-background/85 rounded-lg border border-dashed p-6 text-sm">
          {showArchived ? t('emptyArchived') : t('empty')}
        </p>
      )}

      <ul className="space-y-3">
        {visible.map(item => (
          <li key={item.id}>
            <details
              onToggle={event => {
                if ((event.currentTarget as HTMLDetailsElement).open) open(item)
              }}
              className={cn(
                'border-border bg-background/90 group rounded-lg border border-dashed backdrop-blur-sm',
                item.status === 'new' && 'border-hub border-solid'
              )}
            >
              <summary className="flex cursor-pointer list-none flex-wrap items-center gap-x-3 gap-y-1 p-4">
                {item.status === 'new' && (
                  <span className="bg-hub text-hub-foreground rounded-sm px-1.5 py-0.5 font-mono text-[10px] uppercase">
                    {t('new')}
                  </span>
                )}
                <span className="font-medium">
                  {item.senderName}
                  {item.organization && (
                    <span className="text-muted-foreground font-normal">
                      {' '}
                      · {item.organization}
                    </span>
                  )}
                </span>
                <span className="border-border rounded-sm border px-1.5 py-0.5 font-mono text-[10px] uppercase">
                  {t(`kinds.${item.kind}`)}
                </span>
                <span className="text-muted-foreground ml-auto font-mono text-xs">
                  {format.dateTime(new Date(item.createdAt), {
                    dateStyle: 'medium',
                  })}
                </span>
              </summary>
              <div className="border-border space-y-4 border-t border-dashed p-4">
                <p className="leading-relaxed whitespace-pre-line">
                  {item.message}
                </p>
                <div className="flex flex-wrap gap-2">
                  <Button
                    asChild
                    size="sm"
                    className="bg-hub text-hub-foreground hover:bg-hub/90"
                  >
                    <a
                      href={`mailto:${item.senderEmail}?subject=${encodeURIComponent(t('replySubject'))}`}
                    >
                      <Mail className="h-4 w-4" aria-hidden="true" />
                      {t('reply', { email: item.senderEmail })}
                    </a>
                  </Button>
                  {item.status !== 'archived' && (
                    <Button
                      size="sm"
                      variant="outline"
                      disabled={pending}
                      onClick={() =>
                        run(actions.archive, item.id, current => ({
                          ...current,
                          status: 'archived',
                        }))
                      }
                    >
                      <Archive className="h-4 w-4" aria-hidden="true" />
                      {t('archive')}
                    </Button>
                  )}
                  <Button
                    size="sm"
                    variant="ghost"
                    disabled={pending}
                    onClick={() => {
                      if (window.confirm(t('spamConfirm')))
                        run(actions.spam, item.id, () => null)
                    }}
                  >
                    <ShieldAlert className="h-4 w-4" aria-hidden="true" />
                    {t('spam')}
                  </Button>
                </div>
              </div>
            </details>
          </li>
        ))}
      </ul>
    </div>
  )
}
