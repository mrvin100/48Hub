import type { Metadata } from 'next'
import { getTranslations } from 'next-intl/server'
import { requireActor } from '@/modules/identity'
import { ensureOwnProfile } from '@/modules/profiles'
import { MAX_ITEMS, findOwnShowcase } from '@/modules/showcase'
import {
  linkRepoAndPublish,
  moveAndPublish,
  removeAndPublish,
  setVisibilityAndPublish,
} from './actions'
import { ShowcaseManager } from './showcase-manager'

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations('Showcase')
  return { title: t('title'), robots: { index: false, follow: false } }
}

export default async function ShowcasePage() {
  const actor = await requireActor('/me/showcase')
  const [t, tProfile, handle] = await Promise.all([
    getTranslations('Showcase'),
    getTranslations('Profile'),
    ensureOwnProfile(actor),
  ])

  return (
    <main id="main" className="hub-dot-grid min-h-screen px-4 py-24">
      <div className="mx-auto max-w-3xl">
        <h1 className="text-3xl font-bold tracking-tight">{t('title')}</h1>
        {handle ? (
          <>
            <p className="text-muted-foreground mt-2 max-w-2xl">
              {t('intro', { max: MAX_ITEMS })}
            </p>
            <ShowcaseManager
              items={await findOwnShowcase(actor.userId)}
              max={MAX_ITEMS}
              actions={{
                link: linkRepoAndPublish,
                setVisibility: setVisibilityAndPublish,
                move: moveAndPublish,
                remove: removeAndPublish,
              }}
            />
          </>
        ) : (
          <p className="text-muted-foreground mt-4">{tProfile('notAlumni')}</p>
        )}
      </div>
    </main>
  )
}
