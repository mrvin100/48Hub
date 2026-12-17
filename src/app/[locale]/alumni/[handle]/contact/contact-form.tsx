'use client'

import { useId, useState, useTransition } from 'react'
import { useTranslations } from 'next-intl'
import { AlertCircle, Check } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { Link } from '@/i18n/routing'
import type { ActionResult } from '@/platform/actions'

const FORM_ERRORS = [
  'already_sent',
  'RATE_LIMITED',
  'NOT_FOUND',
  'VALIDATION_ERROR',
] as const
type FormError = (typeof FORM_ERRORS)[number] | 'INTERNAL_ERROR'

function errorOf(result: Extract<ActionResult<unknown>, { ok: false }>) {
  const code = result.error.fieldErrors?.form?.[0] ?? result.error.code
  return (FORM_ERRORS as readonly string[]).includes(code)
    ? (code as FormError)
    : 'INTERNAL_ERROR'
}

const MESSAGE_MAX = 2000

export function ContactForm({
  handle,
  name,
  kinds,
  send,
}: {
  handle: string
  name: string
  kinds: string[]
  /** The contact module's send Server Action, passed by the page. */
  send: (input: unknown) => Promise<ActionResult<{ sent: true }>>
}) {
  const t = useTranslations('Contact')
  const id = useId()
  // When the form was shown; read by the server to spot bots.
  const [startedAt] = useState(() => Date.now())
  const [form, setForm] = useState({
    name: '',
    email: '',
    organization: '',
    kind: kinds[0] ?? 'other',
    message: '',
    consent: false,
    website: '',
  })
  const [error, setError] = useState<FormError | null>(null)
  const [sent, setSent] = useState(false)
  const [pending, startTransition] = useTransition()

  const set = <K extends keyof typeof form>(key: K, value: (typeof form)[K]) =>
    setForm(current => ({ ...current, [key]: value }))

  const submit = (event: React.FormEvent) => {
    event.preventDefault()
    setError(null)
    startTransition(async () => {
      const result = await send({ ...form, handle, startedAt })
      if (result.ok) setSent(true)
      else setError(errorOf(result))
    })
  }

  if (sent) {
    return (
      <div
        role="status"
        className="border-hub/60 mt-8 rounded-lg border border-dashed p-6"
      >
        <p className="flex items-center gap-2 font-medium">
          <Check className="text-hub-ink h-5 w-5" aria-hidden="true" />
          {t('sentTitle')}
        </p>
        <p className="text-muted-foreground mt-2 text-sm">
          {t('sentBody', { name })}
        </p>
        <Link
          href={`/alumni/${handle}`}
          className="mt-4 inline-block text-sm underline underline-offset-4"
        >
          {t('backShort')}
        </Link>
      </div>
    )
  }

  const field = (key: string) => `${id}-${key}`

  return (
    <form onSubmit={submit} className="mt-8 space-y-5" noValidate>
      <div className="grid gap-5 sm:grid-cols-2">
        <div className="space-y-1.5">
          <label htmlFor={field('name')} className="text-sm font-medium">
            {t('name')}
          </label>
          <Input
            id={field('name')}
            value={form.name}
            onChange={e => set('name', e.target.value)}
            autoComplete="name"
            required
            minLength={2}
            maxLength={80}
          />
        </div>
        <div className="space-y-1.5">
          <label htmlFor={field('email')} className="text-sm font-medium">
            {t('email')}
          </label>
          <Input
            id={field('email')}
            type="email"
            value={form.email}
            onChange={e => set('email', e.target.value)}
            autoComplete="email"
            required
            maxLength={200}
          />
        </div>
      </div>

      <div className="grid gap-5 sm:grid-cols-2">
        <div className="space-y-1.5">
          <label
            htmlFor={field('organization')}
            className="text-sm font-medium"
          >
            {t('organization')}{' '}
            <span className="text-muted-foreground font-normal">
              {t('optional')}
            </span>
          </label>
          <Input
            id={field('organization')}
            value={form.organization}
            onChange={e => set('organization', e.target.value)}
            autoComplete="organization"
            maxLength={120}
          />
        </div>
        <div className="space-y-1.5">
          <label htmlFor={field('kind')} className="text-sm font-medium">
            {t('kind')}
          </label>
          <select
            id={field('kind')}
            value={form.kind}
            onChange={e => set('kind', e.target.value)}
            className="border-input bg-background focus-visible:ring-ring/50 h-9 w-full rounded-md border px-3 text-sm outline-none focus-visible:ring-[3px]"
          >
            {kinds.map(kind => (
              <option key={kind} value={kind}>
                {t(`kinds.${kind}`)}
              </option>
            ))}
          </select>
        </div>
      </div>

      <div className="space-y-1.5">
        <label htmlFor={field('message')} className="text-sm font-medium">
          {t('message')}
        </label>
        <Textarea
          id={field('message')}
          value={form.message}
          onChange={e => set('message', e.target.value)}
          rows={7}
          required
          minLength={20}
          maxLength={MESSAGE_MAX}
          aria-describedby={field('message-hint')}
        />
        <p
          id={field('message-hint')}
          className="text-muted-foreground flex justify-between text-xs"
        >
          <span>{t('messageHint')}</span>
          <span className="font-mono">
            {form.message.length}/{MESSAGE_MAX}
          </span>
        </p>
      </div>

      {/* Hidden from people; bots fill it. */}
      <div
        aria-hidden="true"
        className="absolute -left-[9999px] h-0 overflow-hidden"
      >
        <label htmlFor={field('website')}>Website</label>
        <input
          id={field('website')}
          tabIndex={-1}
          autoComplete="off"
          value={form.website}
          onChange={e => set('website', e.target.value)}
        />
      </div>

      <label className="flex items-start gap-3 text-sm">
        <input
          type="checkbox"
          checked={form.consent}
          onChange={e => set('consent', e.target.checked)}
          className="accent-hub mt-0.5 h-4 w-4"
          required
        />
        <span>{t('consent', { name })}</span>
      </label>

      {error && (
        <p
          role="alert"
          className="text-destructive flex items-start gap-2 text-sm"
        >
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
          {t(`errors.${error}`)}
        </p>
      )}

      <div className="flex flex-wrap items-center justify-between gap-4">
        <p className="text-muted-foreground text-xs">
          {t('privacy')}{' '}
          <Link href="/privacy" className="underline underline-offset-4">
            {t('privacyLink')}
          </Link>
        </p>
        <Button
          type="submit"
          disabled={pending || !form.consent}
          className="bg-hub text-hub-foreground hover:bg-hub/90"
        >
          {pending ? t('sending') : t('send')}
        </Button>
      </div>
    </form>
  )
}
