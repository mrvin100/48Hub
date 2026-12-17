import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import { getTranslations } from 'next-intl/server'
import { ArrowLeft } from 'lucide-react'
import { REPORT_REASONS } from '@/modules/moderation'
import { findPublicProfile } from '@/modules/profiles'
import { Link } from '@/i18n/routing'
import { reportProfile } from './actions'
import { ReportForm } from './report-form'

type Params = Promise<{ locale: string; handle: string }>

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations('Report')
  return { title: t('title'), robots: { index: false, follow: false } }
}

export default async function ReportPage({ params }: { params: Params }) {
  const { handle } = await params
  const profile = await findPublicProfile(handle)
  if (!profile) notFound()
  const t = await getTranslations('Report')

  return (
    <main id="main" className="hub-dot-grid min-h-screen px-4 py-24">
      <div className="mx-auto max-w-xl">
        <Link
          href={`/alumni/${profile.handle}`}
          className="text-muted-foreground hover:text-foreground mb-6 inline-flex items-center gap-1.5 font-mono text-xs uppercase"
        >
          <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
          {t('back', { name: profile.name })}
        </Link>
        <div className="border-border bg-background/90 rounded-lg border border-dashed p-6 backdrop-blur-sm sm:p-8">
          <h1 className="text-2xl font-bold tracking-tight">
            {t('heading', { name: profile.name })}
          </h1>
          <p className="text-muted-foreground mt-2 text-sm">{t('intro')}</p>
          <ReportForm
            handle={profile.handle}
            reasons={[...REPORT_REASONS]}
            report={reportProfile}
          />
        </div>
      </div>
    </main>
  )
}
