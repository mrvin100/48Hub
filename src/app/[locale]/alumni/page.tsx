import type { Metadata } from 'next'
import { getLocale, getTranslations } from 'next-intl/server'
import { sharePreview } from '@/app/_seo/site'
import { MapPin } from 'lucide-react'
import {
  PAGE_SIZE,
  getDiscoveryStats,
  parseFilters,
  searchDirectory,
  type DirectoryCard,
} from '@/modules/discovery'
import { OPEN_TO } from '@/modules/profiles'
import { DiscoveryHero } from '@/components/discovery/hero'
import { FilterBar, ViewSwitch } from '@/components/discovery/filter-bar'
import { filterQuery } from '@/components/discovery/filter-query'
import { PixelAvatar } from '@/components/pixel-avatar'
import { Link } from '@/i18n/routing'

type SearchParams = Promise<Record<string, string | string[] | undefined>>

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations('Discovery')
  return {
    title: t('metaTitle'),
    description: t('metaDescription'),
    ...sharePreview(
      await getLocale(),
      '/alumni',
      t('metaTitle'),
      t('metaDescription')
    ),
    alternates: {
      canonical: '/alumni',
      languages: { en: '/alumni', fr: '/fr/alumni' },
    },
  }
}

export default async function DirectoryPage({
  searchParams,
}: {
  searchParams: SearchParams
}) {
  const filters = parseFilters(await searchParams)
  const [t, stats, result] = await Promise.all([
    getTranslations('Discovery'),
    getDiscoveryStats(),
    searchDirectory(filters),
  ])
  const pages = Math.max(1, Math.ceil(result.total / PAGE_SIZE))
  const skillLabel = filters.skill
    ? (result.items
        .flatMap(card =>
          card.skills.filter((_, i) => card.skillSlugs[i] === filters.skill)
        )
        .at(0) ?? null)
    : null
  const query = filterQuery(filters)

  return (
    <main id="main" className="hub-dot-grid min-h-screen">
      <section className="mx-auto max-w-[1280px] px-6 pt-24 pb-8">
        <DiscoveryHero stats={stats}>
          <ViewSwitch view="directory" filters={filters} />
        </DiscoveryHero>
        <div className="mt-10">
          <FilterBar
            view="directory"
            filters={filters}
            fields={result.facets.fields}
            batches={result.facets.batches}
            openToOptions={OPEN_TO.map(value => ({
              value,
              label: t(`openToOptions.${value}`),
            }))}
            skillLabel={skillLabel}
            count={result.total}
            total={result.facets.all}
          />
        </div>
      </section>

      <section
        aria-label={t('viewDirectory')}
        className="mx-auto max-w-[1280px] px-6 pb-20"
      >
        {result.facets.all === 0 ? (
          <p className="text-muted-foreground border-border bg-background border border-dashed px-4 py-6 text-center text-sm">
            {t('emptyIndex')}
          </p>
        ) : (
          <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {result.items.map(card => (
              <li key={card.handle}>
                <AlumniCard card={card} filters={query} />
              </li>
            ))}
          </ul>
        )}

        {pages > 1 && (
          <nav
            aria-label={t('pageOf', { page: filters.page, pages })}
            className="mt-8 flex items-center justify-between font-mono text-xs"
          >
            {filters.page > 1 ? (
              <Link
                href={{
                  pathname: '/alumni',
                  query: { ...query, page: String(filters.page - 1) },
                }}
                className="border-border hover:border-foreground/60 border px-3 py-2"
              >
                {t('previous')}
              </Link>
            ) : (
              <span />
            )}
            <span className="text-muted-foreground">
              {t('pageOf', { page: filters.page, pages })}
            </span>
            {filters.page < pages ? (
              <Link
                href={{
                  pathname: '/alumni',
                  query: { ...query, page: String(filters.page + 1) },
                }}
                className="border-border hover:border-foreground/60 border px-3 py-2"
              >
                {t('next')}
              </Link>
            ) : (
              <span />
            )}
          </nav>
        )}
      </section>
    </main>
  )
}

async function AlumniCard({
  card,
  filters,
}: {
  card: DirectoryCard
  filters: Record<string, string>
}) {
  const t = await getTranslations('Discovery')
  return (
    <article className="border-border bg-background/90 hover:border-foreground/40 relative flex h-full gap-4 border border-dashed p-4 transition-colors">
      <PixelAvatar seed={card.handle} size={48} />
      <div className="min-w-0 flex-1">
        <h2 className="flex items-center gap-2 font-medium">
          <Link
            href={`/alumni/${card.handle}`}
            className="truncate after:absolute after:inset-0 focus-visible:underline"
          >
            {card.name}
          </Link>
          {card.available && (
            <span
              className="bg-hub size-2 shrink-0"
              title={t('availableNow')}
              aria-label={t('availableNow')}
            />
          )}
        </h2>
        {card.headline && (
          <p className="mt-0.5 truncate text-sm">{card.headline}</p>
        )}
        <p className="text-muted-foreground mt-1 truncate font-mono text-[11px]">
          {[card.matricule, card.specialization].filter(Boolean).join(' · ')}
        </p>
        {(card.city || card.country) && (
          <p className="text-muted-foreground mt-1 flex items-center gap-1 text-xs">
            <MapPin className="size-3" aria-hidden="true" />
            {[card.city, card.country].filter(Boolean).join(', ')}
          </p>
        )}
        {card.skills.length > 0 && (
          <ul className="relative z-10 mt-3 flex flex-wrap gap-1.5">
            {card.skills.slice(0, 4).map((skill, i) => (
              <li key={skill}>
                <Link
                  href={{
                    pathname: '/alumni',
                    query: { ...filters, skill: card.skillSlugs[i] },
                  }}
                  className="border-border hover:border-foreground/60 inline-block border px-1.5 py-0.5 font-mono text-[10px]"
                >
                  {skill}
                </Link>
              </li>
            ))}
          </ul>
        )}
      </div>
    </article>
  )
}
