'use client'

import { useState, useTransition } from 'react'
import { useTranslations } from 'next-intl'
import { AlertCircle, ArrowRight, Info } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { PasswordInput } from '@/components/ui/password-input'
import { Link, useRouter } from '@/i18n/routing'
import type { ActionResult } from '@/platform/actions'

const KNOWN_ERRORS = [
  'INVALID_CREDENTIALS',
  'ACCOUNT_SUSPENDED',
  'ACCOUNT_LOCKED',
  'RATE_LIMITED',
  'IDENTITY_UNAVAILABLE',
  'VALIDATION_ERROR',
] as const
type KnownError = (typeof KNOWN_ERRORS)[number] | 'INTERNAL_ERROR'

const toKnownError = (code: string): KnownError =>
  (KNOWN_ERRORS as readonly string[]).includes(code)
    ? (code as KnownError)
    : 'INTERNAL_ERROR'

type SignInStatus =
  | { status: 'signed-in'; member: { userId: string } }
  | { status: 'password-change-required'; portalUrl: string | null }

export function SignInForm({
  next,
  portalUrl,
  signIn,
}: {
  next: string
  portalUrl: string | null
  /** The identity module's sign-in Server Action, passed by the page. */
  signIn: (input: {
    matricule: string
    password: string
  }) => Promise<ActionResult<SignInStatus>>
}) {
  const t = useTranslations('Login')
  const router = useRouter()
  const [matricule, setMatricule] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState<KnownError | null>(null)
  const [passwordChange, setPasswordChange] = useState(false)
  const [pending, startTransition] = useTransition()

  const submit = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    setError(null)
    setPasswordChange(false)
    startTransition(async () => {
      const result = await signIn({ matricule, password })
      if (!result.ok) {
        setError(toKnownError(result.error.code))
        return
      }
      if (result.data.status === 'password-change-required') {
        setPassword('')
        setPasswordChange(true)
        return
      }
      router.replace(next)
      router.refresh()
    })
  }

  return (
    <div className="space-y-6">
      {error && (
        <div
          role="alert"
          className="border-destructive/50 bg-destructive/10 flex items-center gap-3 rounded-lg border p-4"
        >
          <AlertCircle className="text-destructive h-5 w-5 flex-shrink-0" />
          <p className="text-destructive text-sm">{t(`errors.${error}`)}</p>
        </div>
      )}

      {passwordChange && (
        <div
          role="status"
          className="border-primary/40 bg-primary/10 flex items-start gap-3 rounded-lg border p-4"
        >
          <Info className="text-primary mt-0.5 h-5 w-5 flex-shrink-0" />
          <div className="space-y-2 text-sm">
            <p>{t('passwordChange')}</p>
            {portalUrl && (
              <a
                href={portalUrl}
                className="text-primary font-medium hover:underline"
              >
                {t('openPortal')}
              </a>
            )}
          </div>
        </div>
      )}

      <form onSubmit={submit} className="space-y-4" noValidate>
        <div className="space-y-2">
          <label htmlFor="matricule" className="block text-sm font-medium">
            {t('matricule')}
          </label>
          <Input
            id="matricule"
            name="matricule"
            autoComplete="username"
            placeholder={t('matriculePlaceholder')}
            value={matricule}
            onChange={event => setMatricule(event.target.value)}
            disabled={pending}
            aria-describedby="matricule-hint"
            aria-invalid={error === 'INVALID_CREDENTIALS' || undefined}
            className="h-11"
          />
          <p id="matricule-hint" className="text-muted-foreground text-xs">
            {t('matriculeHint')}
          </p>
        </div>

        <div className="space-y-2">
          <label htmlFor="password" className="block text-sm font-medium">
            {t('password')}
          </label>
          <PasswordInput
            id="password"
            name="password"
            autoComplete="current-password"
            placeholder={t('passwordPlaceholder')}
            value={password}
            onChange={event => setPassword(event.target.value)}
            disabled={pending}
            aria-invalid={error === 'INVALID_CREDENTIALS' || undefined}
          />
        </div>

        <Button
          type="submit"
          size="lg"
          disabled={pending || !matricule || !password}
          className="w-full gap-2"
        >
          {pending ? t('submitting') : t('submit')}
          {!pending && <ArrowRight className="h-4 w-4" aria-hidden="true" />}
        </Button>
      </form>

      <div className="space-y-3 text-center text-sm">
        {portalUrl && (
          <p className="text-muted-foreground">
            {t('forgotPassword')}{' '}
            <a
              href={portalUrl}
              className="text-primary font-medium hover:underline"
            >
              {t('reset')}
            </a>
          </p>
        )}
        <p>
          <Link href="/" className="text-primary font-medium hover:underline">
            {t('backToHome')}
          </Link>
        </p>
      </div>
    </div>
  )
}
