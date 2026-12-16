import { getTranslations } from 'next-intl/server'
import { requireActor, signOut } from '@/modules/identity'
import { ensureOwnProfile } from '@/modules/profiles'
import { Link } from '@/i18n/routing'
import { Button } from '@/components/ui/button'
import { SignOutButton } from './sign-out-button'

export default async function MePage() {
  const actor = await requireActor('/me')
  const [t, handle] = await Promise.all([
    getTranslations('Me'),
    ensureOwnProfile(actor),
  ])

  return (
    <main className="mx-auto max-w-2xl px-4 py-24">
      <h1 className="text-3xl font-bold">{t('title')}</h1>
      <p className="text-muted-foreground mt-2">
        {t('signedInAs', { name: actor.name || actor.matricule })}
      </p>

      <dl className="border-border/60 mt-8 grid grid-cols-1 gap-4 rounded-lg border p-6 sm:grid-cols-3">
        <div>
          <dt className="text-muted-foreground text-xs uppercase">
            {t('matricule')}
          </dt>
          <dd className="mt-1 font-mono">{actor.matricule}</dd>
        </div>
        <div>
          <dt className="text-muted-foreground text-xs uppercase">
            {t('batch')}
          </dt>
          <dd className="mt-1">{actor.batch ?? '—'}</dd>
        </div>
        <div>
          <dt className="text-muted-foreground text-xs uppercase">
            {t('roles')}
          </dt>
          <dd className="mt-1">{actor.roles.join(', ')}</dd>
        </div>
      </dl>

      <section className="border-border/60 mt-8 rounded-lg border border-dashed p-6">
        <h2 className="font-mono text-xs tracking-widest uppercase">
          {t('profileTitle')}
        </h2>
        <p className="text-muted-foreground mt-2 text-sm">
          {handle ? t('profileReady') : t('notAlumni')}
        </p>
        {handle && (
          <div className="mt-4 flex flex-wrap gap-3">
            <Button
              asChild
              className="bg-hub text-hub-foreground hover:bg-hub/90"
            >
              <Link href="/me/profile">{t('completeProfile')}</Link>
            </Button>
            <Button asChild variant="outline">
              <Link href={`/alumni/${handle}`}>{t('viewProfile')}</Link>
            </Button>
          </div>
        )}
      </section>

      {handle && (
        <section className="border-border/60 mt-4 rounded-lg border border-dashed p-6">
          <h2 className="font-mono text-xs tracking-widest uppercase">
            {t('showcaseTitle')}
          </h2>
          <p className="text-muted-foreground mt-2 text-sm">
            {t('showcaseHint')}
          </p>
          <Button asChild variant="outline" className="mt-4">
            <Link href="/me/showcase">{t('manageShowcase')}</Link>
          </Button>
        </section>
      )}

      <div className="mt-8">
        <SignOutButton label={t('signOut')} signOut={signOut} />
      </div>
    </main>
  )
}
