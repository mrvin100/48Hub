import { useTranslations } from 'next-intl'
import { ArrowRight } from 'lucide-react'
import { Link } from '@/i18n/routing'

export default function NotFound() {
  const t = useTranslations('NotFound')
  return (
    <main
      id="main"
      className="hub-dot-grid flex min-h-screen items-center justify-center px-4 py-24"
    >
      <div className="border-border bg-background/90 max-w-lg rounded-lg border border-dashed p-8 text-center sm:p-10">
        <p className="text-hub-ink font-mono text-[11px] tracking-[0.2em] uppercase">
          {t('code')}
        </p>
        <h1 className="mt-4 text-3xl font-semibold tracking-tight">
          {t('title')}
        </h1>
        <p className="text-muted-foreground mt-3">{t('body')}</p>
        <div className="mt-8 flex flex-wrap justify-center gap-3">
          <Link
            href="/"
            className="bg-hub text-hub-foreground hover:bg-hub/90 inline-flex h-10 items-center gap-2 rounded-sm px-4 font-mono text-xs tracking-wider uppercase"
          >
            {t('home')}
          </Link>
          <Link
            href="/alumni"
            className="border-border hover:bg-muted inline-flex h-10 items-center gap-2 rounded-sm border border-dashed px-4 font-mono text-xs tracking-wider uppercase"
          >
            {t('directory')}
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Link>
        </div>
      </div>
    </main>
  )
}
