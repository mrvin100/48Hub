import { getTranslations } from 'next-intl/server'
import { canModerate, requireActor, signOut } from '@/modules/identity'
import {
  ensureOwnProfile,
  findEditableProfile,
  profileCompleteness,
} from '@/modules/profiles'
import { countNewRequests } from '@/modules/contact'
import { Link } from '@/i18n/routing'
import { Button } from '@/components/ui/button'
import { SignOutButton } from './sign-out-button'

export default async function MePage() {
  const actor = await requireActor('/me')
  const [t, handle, newRequests] = await Promise.all([
    getTranslations('Me'),
    ensureOwnProfile(actor),
    countNewRequests(actor.userId),
  ])
  const moderator = canModerate(actor.roles)
  const completeness = handle
    ? profileCompleteness((await findEditableProfile(actor)).profile)
    : null

  return (
    <main id="main" className="mx-auto max-w-2xl px-4 py-24">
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
        {completeness && (
          <div className="mt-5">
            <div className="flex items-center justify-between gap-4 font-mono text-xs">
              <span>
                {t('completeness', { percent: completeness.percent })}
              </span>
              <span className="text-muted-foreground">
                {t('completenessHint')}
              </span>
            </div>
            <div
              role="progressbar"
              aria-valuemin={0}
              aria-valuemax={100}
              aria-valuenow={completeness.percent}
              aria-label={t('completenessLabel')}
              className="bg-muted mt-2 h-1.5 overflow-hidden rounded-full"
            >
              <div
                className="bg-hub h-full"
                style={{ width: `${completeness.percent}%` }}
              />
            </div>
            {(completeness.missing.length > 0 ||
              completeness.hidden.length > 0) && (
              <ul className="text-muted-foreground mt-3 space-y-1 text-sm">
                {completeness.missing.map(block => (
                  <li key={block}>
                    <span aria-hidden="true">○ </span>
                    {t(`blocks.${block}.missing`)}
                  </li>
                ))}
                {completeness.hidden.map(block => (
                  <li key={block}>
                    <span aria-hidden="true">◐ </span>
                    {t(`blocks.${block}.hidden`)}
                  </li>
                ))}
              </ul>
            )}
          </div>
        )}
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

      {handle && (
        <section className="border-border/60 mt-4 rounded-lg border border-dashed p-6">
          <h2 className="flex items-center gap-2 font-mono text-xs tracking-widest uppercase">
            {t('requestsTitle')}
            {newRequests > 0 && (
              <span className="bg-hub text-hub-foreground rounded-sm px-1.5 py-0.5 text-[10px]">
                {t('requestsNew', { count: newRequests })}
              </span>
            )}
          </h2>
          <p className="text-muted-foreground mt-2 text-sm">
            {t('requestsHint')}
          </p>
          <Button asChild variant="outline" className="mt-4">
            <Link href="/me/requests">{t('openRequests')}</Link>
          </Button>
        </section>
      )}

      {moderator && (
        <section className="border-border/60 mt-4 rounded-lg border border-dashed p-6">
          <h2 className="font-mono text-xs tracking-widest uppercase">
            {t('moderationTitle')}
          </h2>
          <p className="text-muted-foreground mt-2 text-sm">
            {t('moderationHint')}
          </p>
          <Button asChild variant="outline" className="mt-4">
            <Link href="/moderation">{t('openModeration')}</Link>
          </Button>
        </section>
      )}

      <div className="mt-8">
        <SignOutButton label={t('signOut')} signOut={signOut} />
      </div>
    </main>
  )
}
