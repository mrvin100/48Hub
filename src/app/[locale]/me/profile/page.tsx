import type { Metadata } from 'next'
import { getTranslations } from 'next-intl/server'
import {
  getMemberIdentity,
  identityPortalUrl,
  requireActor,
} from '@/modules/identity'
import {
  AVAILABILITIES,
  LINK_KINDS,
  MAX_SKILLS,
  OPEN_TO,
  ensureOwnProfile,
  findEditableProfile,
} from '@/modules/profiles'
import { saveProfileAndPublish } from './actions'
import { ProfileForm } from './profile-form'

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations('Profile')
  return { title: t('title'), robots: { index: false, follow: false } }
}

export default async function EditProfilePage() {
  const actor = await requireActor('/me/profile')
  const [t, handle] = await Promise.all([
    getTranslations('Profile'),
    ensureOwnProfile(actor),
  ])

  if (!handle) {
    return (
      <main id="main" className="hub-dot-grid min-h-screen px-4 py-24">
        <div className="mx-auto max-w-3xl">
          <h1 className="text-3xl font-bold tracking-tight">{t('title')}</h1>
          <p className="text-muted-foreground mt-4">{t('notAlumni')}</p>
        </div>
      </main>
    )
  }

  const [editable, member] = await Promise.all([
    findEditableProfile(actor),
    getMemberIdentity(actor.userId),
  ])

  return (
    <main id="main" className="hub-dot-grid min-h-screen px-4 py-24">
      <div className="mx-auto max-w-3xl">
        <h1 className="text-3xl font-bold tracking-tight">{t('title')}</h1>
        <p className="text-muted-foreground mt-2 max-w-2xl">{t('intro')}</p>

        <ProfileForm
          initial={editable.profile}
          portalUrl={identityPortalUrl()}
          identity={{
            name: actor.name || actor.matricule,
            matricule: actor.matricule,
            batch: actor.batch,
            specialization: member?.specialization ?? null,
          }}
          options={{
            availabilities: [...AVAILABILITIES],
            openTo: [...OPEN_TO],
            linkKinds: [...LINK_KINDS],
            maxSkills: MAX_SKILLS,
          }}
          save={saveProfileAndPublish}
        />
      </div>
    </main>
  )
}
