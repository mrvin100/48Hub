import type { Metadata } from 'next'
import { getTranslations, setRequestLocale } from 'next-intl/server'
import {
  ArrowRight,
  ArrowUpRight,
  BadgeCheck,
  Building2,
  FolderGit2,
  Flag,
  HandCoins,
  HeartHandshake,
  Mail,
  Users,
} from 'lucide-react'
import {
  getDiscoveryStats,
  listFeaturedAlumni,
  type DirectoryCard,
} from '@/modules/discovery'
import { HeroBackdrop } from '@/components/landing/hero-backdrop'
import { NdopBand } from '@/components/ndop-band'
import { PixelAvatar } from '@/components/pixel-avatar'
import { Link } from '@/i18n/routing'
import { cn } from '@/lib/utils'
import { localized } from '@/app/_seo/site'

/** Counts and featured alumni are refreshed at most every five minutes. */
export const revalidate = 300

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations('Home')
  return {
    title: { absolute: t('metaTitle') },
    description: t('metaDescription'),
    alternates: { canonical: '/', languages: localized('/') },
    openGraph: { title: t('metaTitle'), description: t('metaDescription') },
  }
}

/** The home page still renders when the index cannot be read. */
async function loadIndex() {
  try {
    const [stats, featured] = await Promise.all([
      getDiscoveryStats(),
      listFeaturedAlumni(6),
    ])
    return { stats, featured }
  } catch (error) {
    console.error('[home] discovery index unavailable', error)
    return { stats: null, featured: [] as DirectoryCard[] }
  }
}

const AUDIENCES = [
  { key: 'recruiters', icon: Building2 },
  { key: 'investors', icon: HandCoins },
  { key: 'ngos', icon: HeartHandshake },
  { key: 'openSource', icon: FolderGit2 },
] as const

const STEPS = [
  { key: 'verified', icon: BadgeCheck },
  { key: 'work', icon: FolderGit2 },
  { key: 'contact', icon: Mail },
  { key: 'moderation', icon: Flag },
] as const

export default async function HomePage({
  params,
}: {
  params: Promise<{ locale: string }>
}) {
  const { locale } = await params
  setRequestLocale(locale)
  const [t, { stats, featured }] = await Promise.all([
    getTranslations('Home'),
    loadIndex(),
  ])

  return (
    <main id="main">
      {/* Hero */}
      <section className="relative overflow-hidden px-4 pt-36 pb-20 sm:px-6 sm:pt-44 sm:pb-28">
        <HeroBackdrop />
        <div className="relative mx-auto max-w-6xl">
          <p className="text-hub-ink font-mono text-[11px] tracking-[0.2em] uppercase">
            {t('eyebrow')}
          </p>
          <h1 className="mt-5 max-w-4xl text-[clamp(40px,7vw,84px)] leading-[0.98] font-semibold tracking-[-0.04em]">
            {t('titleLead')}
            <br />
            <span className="text-muted-foreground">{t('titleRest')}</span>
          </h1>
          <p className="text-muted-foreground mt-6 max-w-2xl text-base leading-relaxed sm:text-lg">
            {t('intro')}
          </p>
          <div className="mt-9 flex flex-wrap gap-3">
            <Link
              href="/alumni"
              className="bg-hub text-hub-foreground hover:bg-hub/90 focus-visible:ring-ring/50 inline-flex h-11 items-center gap-2 rounded-sm px-5 font-mono text-xs tracking-wider uppercase outline-none focus-visible:ring-[3px]"
            >
              {t('ctaDirectory')}
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
            <Link
              href="/universe"
              className="border-border bg-background/80 hover:bg-muted focus-visible:ring-ring/50 inline-flex h-11 items-center gap-2 rounded-sm border border-dashed px-5 font-mono text-xs tracking-wider uppercase outline-none focus-visible:ring-[3px]"
            >
              {t('ctaUniverse')}
              <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          </div>

          {stats && stats.alumni > 0 && (
            <dl className="border-border bg-background/90 mt-14 grid max-w-xl grid-cols-3 border">
              {(['alumni', 'cohorts', 'countries'] as const).map(
                (key, index) => (
                  <div
                    key={key}
                    className={cn(
                      'px-5 py-4',
                      index > 0 && 'border-border border-l'
                    )}
                  >
                    <dt className="text-muted-foreground font-mono text-[10px] tracking-[0.16em] uppercase">
                      {t(`stats.${key}`)}
                    </dt>
                    <dd className="mt-2 font-mono text-2xl tabular-nums">
                      {String(stats[key]).padStart(3, '0')}
                    </dd>
                  </div>
                )
              )}
            </dl>
          )}
        </div>
        <NdopBand className="absolute inset-x-0 bottom-0" />
      </section>

      {/* Who it is for */}
      <Section
        index="01"
        label={t('audiencesLabel')}
        title={t('audiencesTitle')}
      >
        <ul className="bg-border border-border grid gap-px overflow-hidden border sm:grid-cols-2 lg:grid-cols-4">
          {AUDIENCES.map(({ key, icon: Icon }) => (
            <li key={key} className="bg-background p-6">
              <Icon className="text-hub-ink h-5 w-5" aria-hidden="true" />
              <h3 className="mt-4 font-medium">
                {t(`audiences.${key}.title`)}
              </h3>
              <p className="text-muted-foreground mt-2 text-sm leading-relaxed">
                {t(`audiences.${key}.body`)}
              </p>
            </li>
          ))}
        </ul>
      </Section>

      {/* How it works */}
      <Section index="02" label={t('stepsLabel')} title={t('stepsTitle')}>
        <ol className="grid gap-6 sm:grid-cols-2">
          {STEPS.map(({ key, icon: Icon }, index) => (
            <li
              key={key}
              className="border-border bg-background/90 flex gap-4 rounded-lg border border-dashed p-6"
            >
              <span className="text-muted-foreground font-mono text-xs tabular-nums">
                {String(index + 1).padStart(2, '0')}
              </span>
              <div>
                <h3 className="flex items-center gap-2 font-medium">
                  <Icon className="text-hub-ink h-4 w-4" aria-hidden="true" />
                  {t(`steps.${key}.title`)}
                </h3>
                <p className="text-muted-foreground mt-2 text-sm leading-relaxed">
                  {t(`steps.${key}.body`)}
                </p>
              </div>
            </li>
          ))}
        </ol>
      </Section>

      {/* Featured alumni */}
      {featured.length > 0 && (
        <Section
          index="03"
          label={t('featuredLabel')}
          title={t('featuredTitle')}
          action={
            <Link
              href="/alumni"
              className="inline-flex items-center gap-1.5 font-mono text-xs uppercase underline-offset-4 hover:underline"
            >
              {t('featuredAll')}
              <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </Link>
          }
        >
          <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {featured.map(card => (
              <li key={card.handle}>
                <article className="border-border bg-background/90 hover:border-foreground/40 relative flex h-full gap-4 border border-dashed p-4 transition-colors">
                  <PixelAvatar seed={card.handle} size={44} />
                  <div className="min-w-0 flex-1">
                    <h3 className="flex items-center gap-2 font-medium">
                      <Link
                        href={`/alumni/${card.handle}`}
                        className="truncate after:absolute after:inset-0 focus-visible:underline"
                      >
                        {card.name}
                      </Link>
                      {card.available && (
                        <span
                          className="bg-hub h-2 w-2 shrink-0 rounded-full"
                          aria-label={t('available')}
                          role="img"
                        />
                      )}
                    </h3>
                    {card.headline && (
                      <p className="text-muted-foreground mt-1 truncate text-sm">
                        {card.headline}
                      </p>
                    )}
                    <p className="text-muted-foreground mt-2 font-mono text-[11px]">
                      {[
                        card.batch && t('cohort', { batch: card.batch }),
                        card.specialization,
                      ]
                        .filter(Boolean)
                        .join('  ·  ')}
                    </p>
                  </div>
                </article>
              </li>
            ))}
          </ul>
        </Section>
      )}

      {/* For alumni */}
      <section className="px-4 py-20 sm:px-6">
        <div className="border-hub/60 bg-background/90 mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-6 rounded-lg border border-dashed p-8 sm:p-10">
          <div className="max-w-2xl">
            <p className="text-hub-ink flex items-center gap-2 font-mono text-[11px] tracking-[0.2em] uppercase">
              <Users className="h-3.5 w-3.5" aria-hidden="true" />
              {t('alumniLabel')}
            </p>
            <h2 className="mt-3 text-2xl font-semibold tracking-tight sm:text-3xl">
              {t('alumniTitle')}
            </h2>
            <p className="text-muted-foreground mt-3 leading-relaxed">
              {t('alumniBody')}
            </p>
          </div>
          <Link
            href="/login"
            className="bg-foreground text-background hover:bg-foreground/90 focus-visible:ring-ring/50 inline-flex h-11 items-center gap-2 rounded-sm px-5 font-mono text-xs tracking-wider uppercase outline-none focus-visible:ring-[3px]"
          >
            {t('alumniCta')}
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Link>
        </div>
      </section>

      {/* About KFOKAM48 */}
      <Section
        id="about"
        index="04"
        label={t('aboutLabel')}
        title={t('aboutTitle')}
      >
        <div className="grid gap-10 lg:grid-cols-[1fr_auto] lg:items-center">
          <div className="text-muted-foreground max-w-2xl space-y-4 leading-relaxed">
            <p>{t('aboutP1')}</p>
            <p>{t('aboutP2')}</p>
            <p className="text-sm">{t('aboutMotifs')}</p>
            <a
              href="https://kfokam48.org"
              target="_blank"
              rel="noopener noreferrer"
              className="text-foreground inline-flex items-center gap-1.5 font-mono text-xs uppercase underline underline-offset-4"
            >
              {t('aboutLink')}
              <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
            </a>
          </div>
          <div
            aria-hidden="true"
            className="hub-dot-grid border-border hidden h-56 w-56 items-center justify-center rounded-lg border border-dashed lg:flex"
          >
            <span className="font-mono text-7xl font-semibold tracking-tighter">
              K<span className="text-hub-ink">48</span>
            </span>
          </div>
        </div>
      </Section>
    </main>
  )
}

function Section({
  id,
  index,
  label,
  title,
  action,
  children,
}: {
  id?: string
  index: string
  label: string
  title: string
  action?: React.ReactNode
  children: React.ReactNode
}) {
  const headingId = `section-${index}`
  return (
    <section
      id={id}
      aria-labelledby={headingId}
      className="border-border scroll-mt-24 border-t border-dashed px-4 py-20 sm:px-6 sm:py-24"
    >
      <div className="mx-auto max-w-6xl">
        <div className="mb-10 flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="text-muted-foreground font-mono text-[11px] tracking-[0.2em] uppercase">
              <span className="text-hub-ink">{index}</span> / {label}
            </p>
            <h2
              id={headingId}
              className="mt-3 max-w-3xl text-3xl font-semibold tracking-[-0.03em] sm:text-4xl"
            >
              {title}
            </h2>
          </div>
          {action}
        </div>
        {children}
      </div>
    </section>
  )
}
