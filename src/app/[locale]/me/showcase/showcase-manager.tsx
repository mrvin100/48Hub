'use client'

import { useState, useTransition } from 'react'
import { useFormatter, useTranslations } from 'next-intl'
import {
  AlertCircle,
  ArrowDown,
  ArrowUp,
  Check,
  ExternalLink,
  Star,
  Trash2,
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { useRouter } from '@/i18n/routing'
import { cn } from '@/lib/utils'
import type { ActionResult } from '@/platform/actions'

interface Item {
  id: string
  source: string
  url: string
  title: string
  description: string | null
  language: string | null
  stars: number
  pushedAt: Date | null
  archived: boolean
  visible: boolean
  available: boolean
}

type Action<T = unknown> = (input: unknown) => Promise<ActionResult<T>>

const KNOWN = [
  'invalid_github_url',
  'limit_reached',
  'already_linked',
  'repo_not_found',
  'GITHUB_UNAVAILABLE',
  'RATE_LIMITED',
  'UNAUTHENTICATED',
] as const
type Known = (typeof KNOWN)[number] | 'INTERNAL_ERROR'

/** The field reason when there is one, otherwise the error code. */
function errorOf(result: Extract<ActionResult<unknown>, { ok: false }>): Known {
  const reason = result.error.fieldErrors?.url?.[0]
  for (const candidate of [reason, result.error.code]) {
    if ((KNOWN as readonly string[]).includes(candidate ?? '')) {
      return candidate as Known
    }
  }
  return 'INTERNAL_ERROR'
}

/**
 * Lists the alumni's linked work and lets them link a GitHub repository,
 * show or hide each piece, change the order and remove one. The page is
 * refreshed from the server after each change.
 */
export function ShowcaseManager({
  items,
  max,
  actions,
}: {
  items: Item[]
  max: number
  /** Server Actions passed by the page. */
  actions: {
    link: Action<{ title: string }>
    setVisibility: Action
    move: Action
    remove: Action
  }
}) {
  const t = useTranslations('Showcase')
  const format = useFormatter()
  const router = useRouter()
  const [url, setUrl] = useState('')
  const [error, setError] = useState<Known | null>(null)
  const [notice, setNotice] = useState<string | null>(null)
  const [pending, startTransition] = useTransition()

  const run = (
    action: () => Promise<ActionResult<unknown>>,
    onDone?: () => void
  ) => {
    setError(null)
    setNotice(null)
    startTransition(async () => {
      const result = await action()
      if (!result.ok) {
        setError(errorOf(result))
        return
      }
      onDone?.()
      router.refresh()
    })
  }

  const link = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    setError(null)
    setNotice(null)
    startTransition(async () => {
      const result = await actions.link({ url })
      if (!result.ok) {
        setError(errorOf(result))
        return
      }
      setUrl('')
      setNotice(t('added', { title: result.data.title }))
      router.refresh()
    })
  }

  const full = items.length >= max

  return (
    <div className="mt-10 space-y-6">
      <form
        onSubmit={link}
        className="border-border bg-background/85 space-y-3 rounded-lg border border-dashed p-5 backdrop-blur-sm"
        noValidate
      >
        <div className="flex items-center justify-between gap-4">
          <label
            htmlFor="repo-url"
            className="font-mono text-xs tracking-widest uppercase"
          >
            {t('addLabel')}
          </label>
          <span className="text-muted-foreground font-mono text-xs">
            {t('count', { count: items.length, max })}
          </span>
        </div>
        <div className="flex gap-2">
          <Input
            id="repo-url"
            type="url"
            inputMode="url"
            value={url}
            onChange={event => setUrl(event.target.value)}
            placeholder={t('addPlaceholder')}
            maxLength={300}
            disabled={full || pending}
            aria-invalid={error !== null}
            className="font-mono"
          />
          <Button
            type="submit"
            disabled={full || pending || !url.trim()}
            className="bg-hub text-hub-foreground hover:bg-hub/90"
          >
            {pending ? t('adding') : t('add')}
          </Button>
        </div>
        {error && (
          <p
            role="alert"
            className="text-destructive flex items-center gap-1.5 text-sm"
          >
            <AlertCircle className="size-4" aria-hidden="true" />
            {t(`errors.${error}`)}
          </p>
        )}
        {notice && (
          <p role="status" className="flex items-center gap-1.5 text-sm">
            <Check className="text-hub-ink size-4" aria-hidden="true" />
            {notice}
          </p>
        )}
      </form>

      {items.length === 0 ? (
        <p className="text-muted-foreground border-border bg-background/85 rounded-lg border border-dashed p-6 text-center text-sm">
          {t('empty')}
        </p>
      ) : (
        <ol className="space-y-3">
          {items.map((item, index) => (
            <li
              key={item.id}
              className={cn(
                'border-border bg-background/85 rounded-lg border border-dashed p-4 backdrop-blur-sm',
                (!item.visible || !item.available) && 'opacity-70'
              )}
            >
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="min-w-0 flex-1">
                  <a
                    href={item.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex items-center gap-1.5 font-mono text-sm font-medium underline-offset-4 hover:underline"
                  >
                    {item.title}
                    <ExternalLink
                      className="size-3.5 shrink-0"
                      aria-hidden="true"
                    />
                  </a>
                  {item.description && (
                    <p className="text-muted-foreground mt-1 text-sm">
                      {item.description}
                    </p>
                  )}
                  <p className="text-muted-foreground mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 font-mono text-[11px]">
                    <span className="border-border border px-1 uppercase">
                      GitHub
                    </span>
                    {item.language && <span>{item.language}</span>}
                    <span className="flex items-center gap-1">
                      <Star className="size-3" aria-hidden="true" />
                      {t('stars', { count: item.stars })}
                    </span>
                    {item.archived && <span>{t('archived')}</span>}
                    {item.pushedAt && (
                      <span>
                        {t('updated', {
                          date: format.dateTime(new Date(item.pushedAt), {
                            dateStyle: 'medium',
                          }),
                        })}
                      </span>
                    )}
                  </p>
                  {!item.available && (
                    <p className="text-destructive mt-2 text-xs">
                      {t('unavailable')}
                    </p>
                  )}
                </div>

                <div className="flex items-center gap-1">
                  <label className="mr-2 flex cursor-pointer items-center gap-2">
                    <input
                      type="checkbox"
                      role="switch"
                      checked={item.visible}
                      disabled={pending}
                      onChange={event =>
                        run(() =>
                          actions.setVisibility({
                            id: item.id,
                            visible: event.target.checked,
                          })
                        )
                      }
                      aria-label={t('showLabel', { title: item.title })}
                      className="accent-[#c6f432]"
                    />
                    <span className="font-mono text-xs" aria-hidden="true">
                      {item.visible ? t('shown') : t('hidden')}
                    </span>
                  </label>
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon-sm"
                    disabled={pending || index === 0}
                    onClick={() =>
                      run(() => actions.move({ id: item.id, direction: 'up' }))
                    }
                    aria-label={t('moveUp', { title: item.title })}
                  >
                    <ArrowUp aria-hidden="true" />
                  </Button>
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon-sm"
                    disabled={pending || index === items.length - 1}
                    onClick={() =>
                      run(() =>
                        actions.move({ id: item.id, direction: 'down' })
                      )
                    }
                    aria-label={t('moveDown', { title: item.title })}
                  >
                    <ArrowDown aria-hidden="true" />
                  </Button>
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon-sm"
                    disabled={pending}
                    onClick={() => {
                      if (
                        window.confirm(
                          t('confirmRemove', { title: item.title })
                        )
                      ) {
                        run(() => actions.remove({ id: item.id }))
                      }
                    }}
                    aria-label={t('removeLabel', { title: item.title })}
                  >
                    <Trash2 aria-hidden="true" />
                  </Button>
                </div>
              </div>
            </li>
          ))}
        </ol>
      )}

      <section className="border-border rounded-lg border border-dashed p-5 opacity-80">
        <h2 className="font-mono text-xs tracking-widest uppercase">
          {t('lp48Title')}
        </h2>
        <p className="text-muted-foreground mt-2 text-sm">{t('lp48Soon')}</p>
      </section>
    </div>
  )
}
