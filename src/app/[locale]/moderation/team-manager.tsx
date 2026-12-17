'use client'

import { useId, useState, useTransition } from 'react'
import { useFormatter, useTranslations } from 'next-intl'
import { UserMinus, UserPlus } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { useRouter } from '@/i18n/routing'
import type { ActionResult } from '@/platform/actions'

interface Moderator {
  userId: string
  matricule: string
  name: string
  grantedAt: string
}

type Action = (input: unknown) => Promise<ActionResult<unknown>>

const FIELD_ERRORS = ['unknown_member', 'inactive_member'] as const

export function TeamManager({
  moderators,
  actions,
}: {
  moderators: Moderator[]
  /** The identity module's Server Actions, passed by the page. */
  actions: { grant: Action; revoke: Action }
}) {
  const t = useTranslations('Moderation.team')
  const format = useFormatter()
  const router = useRouter()
  const id = useId()
  const [matricule, setMatricule] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [pending, startTransition] = useTransition()

  const run = (action: Action, input: unknown, after?: () => void) =>
    startTransition(async () => {
      setError(null)
      const result = await action(input)
      if (result.ok) {
        after?.()
        router.refresh()
        return
      }
      const field = result.error.fieldErrors?.matricule?.[0]
      setError(
        field && (FIELD_ERRORS as readonly string[]).includes(field)
          ? field
          : 'failed'
      )
    })

  return (
    <section>
      <h2 className="text-muted-foreground mb-2 font-mono text-xs tracking-widest uppercase">
        {t('title', { count: moderators.length })}
      </h2>
      <p className="text-muted-foreground mb-4 text-sm">{t('intro')}</p>

      <form
        onSubmit={event => {
          event.preventDefault()
          if (matricule.trim())
            run(actions.grant, { matricule }, () => setMatricule(''))
        }}
        className="border-border bg-background/90 flex flex-wrap items-end gap-3 rounded-lg border border-dashed p-4"
      >
        <div className="space-y-1.5">
          <label htmlFor={`${id}-matricule`} className="text-sm font-medium">
            {t('matricule')}
          </label>
          <Input
            id={`${id}-matricule`}
            value={matricule}
            onChange={e => setMatricule(e.target.value)}
            placeholder="K48-0001"
            className="h-9 w-48 font-mono"
            aria-describedby={error ? `${id}-error` : undefined}
          />
        </div>
        <Button type="submit" size="sm" disabled={pending || !matricule.trim()}>
          <UserPlus className="h-4 w-4" aria-hidden="true" />
          {t('grant')}
        </Button>
        {error && (
          <p
            id={`${id}-error`}
            role="alert"
            className="text-destructive w-full text-sm"
          >
            {t(`errors.${error}`)}
          </p>
        )}
      </form>

      {moderators.length > 0 && (
        <ul className="divide-border border-border bg-background/90 mt-3 divide-y divide-dashed rounded-lg border border-dashed text-sm">
          {moderators.map(moderator => (
            <li
              key={moderator.userId}
              className="flex flex-wrap items-center gap-x-3 gap-y-1 p-3"
            >
              <span className="font-medium">{moderator.name}</span>
              <span className="text-muted-foreground font-mono text-xs">
                {moderator.matricule}
              </span>
              <span className="text-muted-foreground font-mono text-xs">
                {t('since', {
                  date: format.dateTime(new Date(moderator.grantedAt), {
                    dateStyle: 'medium',
                  }),
                })}
              </span>
              <Button
                size="sm"
                variant="ghost"
                className="ml-auto"
                disabled={pending}
                onClick={() => {
                  if (
                    window.confirm(t('revokeConfirm', { name: moderator.name }))
                  )
                    run(actions.revoke, { userId: moderator.userId })
                }}
              >
                <UserMinus className="h-4 w-4" aria-hidden="true" />
                {t('revoke')}
              </Button>
            </li>
          ))}
        </ul>
      )}
    </section>
  )
}
