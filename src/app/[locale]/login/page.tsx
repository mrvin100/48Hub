import { getTranslations } from 'next-intl/server'
import { getCurrentActor, identityPortalUrl } from '@/modules/identity'
import { redirect } from '@/i18n/routing'
import { signInToHub } from './actions'
import { SignInForm } from './sign-in-form'

/** Only local paths are accepted after sign-in, never another site. */
function safeNext(value: string | string[] | undefined): string {
  const next = Array.isArray(value) ? value[0] : value
  return next && next.startsWith('/') && !next.startsWith('//') ? next : '/me'
}

export default async function LoginPage({
  params,
  searchParams,
}: {
  params: Promise<{ locale: string }>
  searchParams: Promise<{ next?: string | string[] }>
}) {
  const [{ locale }, query] = await Promise.all([params, searchParams])
  const next = safeNext(query.next)
  if (await getCurrentActor()) {
    redirect({ href: next, locale })
  }
  const t = await getTranslations('Login')
  const portalUrl = identityPortalUrl()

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
          <SignInForm next={next} portalUrl={portalUrl} signIn={signInToHub} />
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
