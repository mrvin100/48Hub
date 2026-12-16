import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import { getTranslations } from 'next-intl/server'
import { ArrowLeft } from 'lucide-react'
import { CONTACT_KINDS } from '@/modules/contact'
import { findPublicProfile } from '@/modules/profiles'
import { Link } from '@/i18n/routing'
import { sendContactAndNotify } from './actions'
import { ContactForm } from './contact-form'

type Params = Promise<{ locale: string; handle: string }>

export async function generateMetadata({
  params,
}: {
  params: Params
}): Promise<Metadata> {
  const { handle } = await params
  const [t, profile] = await Promise.all([
    getTranslations('Contact'),
    findPublicProfile(handle),
  ])
  return {
    title: profile ? t('metaTitle', { name: profile.name }) : t('title'),
    robots: { index: false, follow: false },
  }
}

export default async function ContactPage({ params }: { params: Params }) {
  const { handle } = await params
  const profile = await findPublicProfile(handle)
  if (!profile) notFound()
  const t = await getTranslations('Contact')

  return (
    <main id="main" className="hub-dot-grid min-h-screen px-4 py-24">
      <div className="mx-auto max-w-2xl">
        <Link
          href={`/alumni/${profile.handle}`}
          className="text-muted-foreground hover:text-foreground mb-6 inline-flex items-center gap-1.5 font-mono text-xs uppercase"
        >
          <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
          {t('back', { name: profile.name })}
        </Link>
        <div className="border-border bg-background/90 rounded-lg border border-dashed p-6 backdrop-blur-sm sm:p-8">
          <h1 className="text-3xl font-bold tracking-tight">
            {t('heading', { name: profile.name })}
          </h1>
          <p className="text-muted-foreground mt-2">{t('intro')}</p>
          <ContactForm
            handle={profile.handle}
            name={profile.name}
            kinds={[...CONTACT_KINDS]}
            send={sendContactAndNotify}
          />
        </div>
      </div>
    </main>
  )
}
