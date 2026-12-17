import { getTranslations } from 'next-intl/server'
import { AlertCircle, ArrowRight, ShieldCheck } from 'lucide-react'
import { getCurrentActor } from '@/modules/identity'
import { buttonVariants } from '@/components/ui/button'
import { redirect } from '@/i18n/routing'

/** Only local paths are accepted after sign-in, never another site. */
function safeNext(value: string | string[] | undefined): string {
  const next = Array.isArray(value) ? value[0] : value
  return next && next.startsWith('/') && !next.startsWith('//') ? next : '/me'
}

const FAILURES = [
  'cancelled',
  'expired',
  'unavailable',
  'not-configured',
] as const
type Failure = (typeof FAILURES)[number]

function failureOf(value: string | string[] | undefined): Failure | null {
  const error = Array.isArray(value) ? value[0] : value
  return (FAILURES as readonly string[]).includes(error ?? '')
    ? (error as Failure)
    : null
}

export default async function LoginPage({
  params,
  searchParams,
}: {
  params: Promise<{ locale: string }>
  searchParams: Promise<{
    next?: string | string[]
    error?: string | string[]
  }>
}) {
  const [{ locale }, query] = await Promise.all([params, searchParams])
  const next = safeNext(query.next)
  if (await getCurrentActor()) {
    redirect({ href: next, locale })
  }
  const t = await getTranslations('Login')
  const failure = failureOf(query.error)
  const signInHref = `/api/auth/sign-in?${new URLSearchParams({ next, locale })}`

  return (
    <main
      id="main"
      className="from-background to-background/95 flex min-h-screen items-center justify-center bg-gradient-to-br px-4"
    >
      <div className="w-full max-w-md">
        <div className="space-y-8">
          <div className="space-y-2">
            <h1 className="text-3xl font-bold">{t('title')}</h1>
            <p className="text-muted-foreground">{t('subtitle')}</p>
          </div>

          {failure && (
            <div
              role="alert"
              className="border-destructive/50 bg-destructive/10 flex items-center gap-3 rounded-lg border p-4"
            >
              <AlertCircle className="text-destructive h-5 w-5 flex-shrink-0" />
              <p className="text-destructive text-sm">
                {t(`errors.${failure}`)}
              </p>
            </div>
          )}

          <div className="space-y-4">
            {/* A plain link: the browser leaves 48hub for the 48ID page. */}
            <a
              href={signInHref}
              className={buttonVariants({ size: 'lg', className: 'w-full' })}
            >
              {t('continue')}
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </a>
            <p className="text-muted-foreground flex items-start gap-2 text-sm">
              <ShieldCheck
                className="mt-0.5 h-4 w-4 flex-shrink-0"
                aria-hidden="true"
              />
              {t('howItWorks')}
            </p>
          </div>
        </div>
        <div className="border-border/50 mt-12 border-t pt-6">
          <p className="text-muted-foreground text-center text-xs">
            {t('platformNote')}
          </p>
        </div>
      </div>
    </main>
  )
}
