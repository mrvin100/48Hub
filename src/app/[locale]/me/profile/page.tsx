import type { Metadata } from 'next'
import { getTranslations } from 'next-intl/server'
import { getMemberIdentity, requireActor } from '@/modules/identity'
import {
  AVAILABILITIES,
  LINK_KINDS,
  MAX_SKILLS,
  OPEN_TO,
  findEditableProfile,
  saveProfile,
} from '@/modules/profiles'
import { ProfileForm } from './profile-form'

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations('Profile')
  return { title: t('title'), robots: { index: false, follow: false } }
}

export default async function EditProfilePage() {
  const actor = await requireActor('/me/profile')
  const [t, editable, member] = await Promise.all([
    getTranslations('Profile'),
    findEditableProfile(actor),
    getMemberIdentity(actor.userId),
  ])

  return (
    <main className="hub-dot-grid min-h-screen px-4 py-24">
      <div className="mx-auto max-w-3xl">
        <h1 className="text-3xl font-bold tracking-tight">{t('title')}</h1>
        <p className="text-muted-foreground mt-2 max-w-2xl">{t('intro')}</p>

        <ProfileForm
          initial={editable.profile}
          exists={editable.exists}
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
          save={saveProfile}
        />
      </div>
    </main>
  )
}
