'use client'

import { useId, useState, useTransition } from 'react'
import { useTranslations } from 'next-intl'
import { AlertCircle, Check } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Textarea } from '@/components/ui/textarea'
import { Link } from '@/i18n/routing'
import type { ActionResult } from '@/platform/actions'

export function ReportForm({
  handle,
  reasons,
  report,
}: {
  handle: string
  reasons: string[]
  /** The report Server Action, passed by the page. */
  report: (input: unknown) => Promise<ActionResult<{ received: true }>>
}) {
  const t = useTranslations('Report')
  const id = useId()
  const [reason, setReason] = useState<string | null>(null)
  const [details, setDetails] = useState('')
  const [website, setWebsite] = useState('')
  const [failed, setFailed] = useState<'RATE_LIMITED' | 'OTHER' | null>(null)
  const [done, setDone] = useState(false)
  const [pending, startTransition] = useTransition()

  const submit = (event: React.FormEvent) => {
    event.preventDefault()
    if (!reason) return
    setFailed(null)
    startTransition(async () => {
      const result = await report({ handle, reason, details, website })
      if (result.ok) setDone(true)
      else
        setFailed(
          result.error.code === 'RATE_LIMITED' ? 'RATE_LIMITED' : 'OTHER'
        )
    })
  }

  if (done) {
    return (
      <div role="status" className="mt-6 space-y-3">
        <p className="flex items-center gap-2 font-medium">
          <Check className="text-hub-ink h-5 w-5" aria-hidden="true" />
          {t('doneTitle')}
        </p>
        <p className="text-muted-foreground text-sm">{t('doneBody')}</p>
        <Link
          href={`/alumni/${handle}`}
          className="inline-block text-sm underline underline-offset-4"
        >
          {t('backShort')}
        </Link>
      </div>
    )
  }

  return (
    <form onSubmit={submit} className="mt-6 space-y-5">
      <fieldset className="space-y-2">
        <legend className="mb-2 text-sm font-medium">{t('reason')}</legend>
        {reasons.map(value => (
          <label
            key={value}
            className="border-border has-[:checked]:border-foreground flex cursor-pointer items-center gap-3 rounded-sm border border-dashed px-3 py-2 text-sm"
          >
            <input
              type="radio"
              name={`${id}-reason`}
              value={value}
              checked={reason === value}
              onChange={() => setReason(value)}
              className="accent-foreground"
            />
            {t(`reasons.${value}`)}
          </label>
        ))}
      </fieldset>

      <div className="space-y-1.5">
        <label htmlFor={`${id}-details`} className="text-sm font-medium">
          {t('details')}{' '}
          <span className="text-muted-foreground font-normal">
            {t('optional')}
          </span>
        </label>
        <Textarea
          id={`${id}-details`}
          value={details}
          onChange={e => setDetails(e.target.value)}
          rows={4}
          maxLength={1000}
        />
      </div>

      <div
        aria-hidden="true"
        className="absolute -left-[9999px] h-0 overflow-hidden"
      >
        <label htmlFor={`${id}-website`}>Website</label>
        <input
          id={`${id}-website`}
          tabIndex={-1}
          autoComplete="off"
          value={website}
          onChange={e => setWebsite(e.target.value)}
        />
      </div>

      {failed && (
        <p
          role="alert"
          className="text-destructive flex items-center gap-2 text-sm"
        >
          <AlertCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
          {t(
            failed === 'RATE_LIMITED' ? 'errors.RATE_LIMITED' : 'errors.OTHER'
          )}
        </p>
      )}

      <Button type="submit" variant="outline" disabled={pending || !reason}>
        {pending ? t('sending') : t('send')}
      </Button>
    </form>
  )
}
