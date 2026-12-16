import type { Metadata } from 'next'
import { getTranslations } from 'next-intl/server'
import { ArrowLeft } from 'lucide-react'
import { requireActor } from '@/modules/identity'
import {
  archiveRequest,
  findInbox,
  markRequestRead,
  reportRequestAsSpam,
} from '@/modules/contact'
import { Link } from '@/i18n/routing'
import { RequestsList } from './requests-list'

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations('Requests')
  return { title: t('title'), robots: { index: false, follow: false } }
}

export default async function RequestsPage() {
  const actor = await requireActor('/me/requests')
  const [t, requests] = await Promise.all([
    getTranslations('Requests'),
    findInbox(actor.userId),
  ])

  return (
    <main id="main" className="hub-dot-grid min-h-screen px-4 py-24">
      <div className="mx-auto max-w-3xl">
        <Link
          href="/me"
          className="text-muted-foreground hover:text-foreground mb-6 inline-flex items-center gap-1.5 font-mono text-xs uppercase"
        >
          <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
          {t('back')}
        </Link>
        <h1 className="text-3xl font-bold tracking-tight">{t('title')}</h1>
        <p className="text-muted-foreground mt-2">{t('intro')}</p>
        <RequestsList
          initial={requests.map(request => ({
            ...request,
            createdAt: request.createdAt.toISOString(),
          }))}
          actions={{
            read: markRequestRead,
            archive: archiveRequest,
            spam: reportRequestAsSpam,
          }}
        />
      </div>
    </main>
  )
}
