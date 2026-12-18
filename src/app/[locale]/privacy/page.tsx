import type { Metadata } from 'next'
import { getLocale, getTranslations, setRequestLocale } from 'next-intl/server'
import { RETENTION_MONTHS } from '@/modules/contact'
import { localized, sharePreview } from '@/app/_seo/site'
import { contactEmail } from '@/lib/contact-email'

const SECTIONS = [
  'alumni',
  'visitors',
  'reports',
  'browser',
  'providers',
  'rights',
] as const

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations('Privacy')
  return {
    title: t('title'),
    description: t('intro'),
    ...sharePreview(await getLocale(), '/privacy', t('title'), t('intro')),
    alternates: { canonical: '/privacy', languages: localized('/privacy') },
  }
}

export default async function PrivacyPage({
  params,
}: {
  params: Promise<{ locale: string }>
}) {
  const { locale } = await params
  setRequestLocale(locale)
  const t = await getTranslations('Privacy')

  return (
    <main id="main" className="hub-dot-grid min-h-screen px-4 py-28">
      <article className="border-border bg-background/95 mx-auto max-w-3xl rounded-lg border border-dashed p-6 sm:p-10">
        <p className="text-hub-ink font-mono text-[11px] tracking-[0.2em] uppercase">
          {t('eyebrow')}
        </p>
        <h1 className="mt-4 text-3xl font-semibold tracking-tight sm:text-4xl">
          {t('title')}
        </h1>
        <p className="text-muted-foreground mt-4 leading-relaxed">
          {t('intro')}
        </p>
        <p className="text-muted-foreground mt-2 font-mono text-xs">
          {t('updated')}
        </p>

        {SECTIONS.map(section => (
          <section key={section} className="mt-10">
            <h2 className="text-lg font-semibold">{t(`${section}.title`)}</h2>
            <ul className="text-muted-foreground mt-3 list-disc space-y-2 pl-5 leading-relaxed">
              {(t.raw(`${section}.items`) as string[]).map(item => (
                <li key={item}>
                  {item.replace('{months}', String(RETENTION_MONTHS))}
                </li>
              ))}
            </ul>
          </section>
        ))}

        <p className="border-border mt-10 border-t border-dashed pt-6 text-sm">
          {t('contact')}{' '}
          <a
            href={`mailto:${contactEmail()}`}
            className="underline underline-offset-4"
          >
            {contactEmail()}
          </a>
        </p>
      </article>
    </main>
  )
}
