import { getTranslations } from 'next-intl/server'
import { requireActor, signOut } from '@/modules/identity'
import { SignOutButton } from './sign-out-button'

export default async function MePage() {
  const actor = await requireActor('/me')
  const t = await getTranslations('Me')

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

      <p className="text-muted-foreground mt-8 text-sm">{t('profileComing')}</p>

      <div className="mt-8">
        <SignOutButton label={t('signOut')} signOut={signOut} />
      </div>
    </main>
  )
}
