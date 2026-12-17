'use client'

import { useEffect } from 'react'
import { useTranslations } from 'next-intl'
import { Link } from '@/i18n/routing'

export default function Error({
  error,
  reset,
}: {
  error: Error & { digest?: string }
  reset: () => void
}) {
  const t = useTranslations('ErrorPage')

  useEffect(() => {
    console.error('[page] render failed', error)
  }, [error])

  return (
    <main
      id="main"
      className="hub-dot-grid flex min-h-screen items-center justify-center px-4 py-24"
    >
      <div
        role="alert"
        className="border-border bg-background/90 max-w-lg rounded-lg border border-dashed p-8 text-center sm:p-10"
      >
        <h1 className="text-3xl font-semibold tracking-tight">{t('title')}</h1>
        <p className="text-muted-foreground mt-3">{t('body')}</p>
        {error.digest && (
          <p className="text-muted-foreground mt-4 font-mono text-xs">
            {t('reference', { digest: error.digest })}
          </p>
        )}
        <div className="mt-8 flex flex-wrap justify-center gap-3">
          <button
            type="button"
            onClick={reset}
            className="bg-hub text-hub-foreground hover:bg-hub/90 inline-flex h-10 items-center rounded-sm px-4 font-mono text-xs tracking-wider uppercase"
          >
            {t('retry')}
          </button>
          <Link
            href="/"
            className="border-border hover:bg-muted inline-flex h-10 items-center rounded-sm border border-dashed px-4 font-mono text-xs tracking-wider uppercase"
          >
            {t('home')}
          </Link>
        </div>
      </div>
    </main>
  )
}
