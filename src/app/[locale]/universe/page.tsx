import type { Metadata } from 'next'
import { getLocale, getTranslations } from 'next-intl/server'
import { sharePreview } from '@/app/_seo/site'
import {
  OTHER_REGION,
  getDiscoveryStats,
  getUniverse,
  parseFilters,
} from '@/modules/discovery'
import { OPEN_TO } from '@/modules/profiles'
import { DiscoveryHero } from '@/components/discovery/hero'
import { FilterBar, ViewSwitch } from '@/components/discovery/filter-bar'
import { filterQuery } from '@/components/discovery/filter-query'
import { UniverseStage } from '@/components/discovery/universe-stage'
import { Link } from '@/i18n/routing'

type SearchParams = Promise<Record<string, string | string[] | undefined>>

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations('Discovery')
  return {
    title: t('universeMetaTitle'),
    description: t('metaDescription'),
    ...sharePreview(
      await getLocale(),
      '/universe',
      t('universeMetaTitle'),
      t('metaDescription')
    ),
    alternates: {
      canonical: '/universe',
      languages: { en: '/universe', fr: '/fr/universe' },
    },
  }
}

export default async function UniversePage({
  searchParams,
}: {
  searchParams: SearchParams
}) {
  const filters = parseFilters(await searchParams)
  const [t, stats, universe] = await Promise.all([
    getTranslations('Discovery'),
    getDiscoveryStats(),
    getUniverse(filters),
  ])

  const openToLabels = Object.fromEntries(
    OPEN_TO.map(value => [value, t(`openToOptions.${value}`)])
  )
  const regionLabel = (id: string, label: string | null) =>
    id === OTHER_REGION || !label ? t('otherRegion') : label
  const zoomRegion =
    filters.field &&
    universe.regions.some(region => region.id === filters.field)
      ? filters.field
      : null

  return (
    <main id="main" className="hub-dot-grid min-h-screen">
      <section className="mx-auto max-w-[1280px] px-6 pt-24 pb-8">
        <DiscoveryHero stats={stats}>
          <ViewSwitch view="universe" filters={filters} />
        </DiscoveryHero>
        <div className="mt-10">
          <FilterBar
            view="universe"
            filters={filters}
            fields={universe.facets.fields}
            batches={universe.facets.batches}
            openToOptions={OPEN_TO.map(value => ({
              value,
              label: openToLabels[value],
            }))}
            count={universe.matching}
            total={universe.total}
          />
        </div>
      </section>

      <section
        aria-label={t('viewUniverse')}
        className="mx-auto max-w-[1280px] px-6 pb-20"
      >
        <div className="border-border bg-background flex flex-col items-start gap-3 border border-dashed p-4 text-sm md:hidden">
          <p>{t('universeNarrow')}</p>
          <Link
            href={{ pathname: '/alumni', query: filterQuery(filters) }}
            className="bg-hub text-hub-foreground px-3 py-2 font-mono text-xs tracking-wider uppercase"
          >
            {t('openDirectory')}
          </Link>
        </div>

        <div className="hidden md:block">
          {universe.total === 0 ? (
            <p className="text-muted-foreground border-border bg-background border border-dashed px-4 py-6 text-center text-sm">
              {t('emptyIndex')}
            </p>
          ) : (
            <UniverseStage
              regions={universe.regions.map(region => ({
                ...region,
                label: regionLabel(region.id, region.label),
                field: region.id === OTHER_REGION ? null : region.id,
              }))}
              stars={universe.stars}
              links={universe.links}
              zoomRegion={zoomRegion}
              batch={filters.batch}
              openToLabels={openToLabels}
            />
          )}
        </div>
      </section>
    </main>
  )
}
