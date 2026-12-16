import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import { getFormatter, getTranslations } from 'next-intl/server'
import {
  BadgeCheck,
  ExternalLink,
  Flag,
  Mail,
  MapPin,
  Pencil,
  Star,
} from 'lucide-react'
import { getCurrentActor } from '@/modules/identity'
import { findPublicShowcase } from '@/modules/showcase'
import {
  findProfileHandle,
  findProfileOwnerId,
  findPublicProfile,
  summaryOf,
  type PublicProfile,
} from '@/modules/profiles'
import { Link } from '@/i18n/routing'
import { cn } from '@/lib/utils'

type Params = Promise<{ locale: string; handle: string }>

const siteUrl = () =>
  process.env.NEXT_PUBLIC_SITE_URL || 'https://48hub.vercel.app'

export async function generateMetadata({
  params,
}: {
  params: Params
}): Promise<Metadata> {
  const { handle } = await params
  const profile = await findPublicProfile(handle)
  if (!profile) return { robots: { index: false } }

  const t = await getTranslations('PublicProfile')
  const summary = summaryOf(profile)
  const description = t('metaDescription', { name: profile.name, summary })
  const path = `/alumni/${profile.handle}`
  return {
    title: profile.name,
    description,
    alternates: {
      canonical: path,
      languages: { en: path, fr: `/fr${path}` },
    },
    openGraph: {
      type: 'profile',
      title: profile.name,
      description,
      url: path,
    },
    twitter: { card: 'summary_large_image', title: profile.name, description },
  }
}

/** schema.org data, built from public fields only. */
function personJsonLd(profile: PublicProfile) {
  const sameAs = Object.values(profile.links ?? {})
  return {
    '@context': 'https://schema.org',
    '@type': 'Person',
    name: profile.name,
    url: `${siteUrl()}/alumni/${profile.handle}`,
    ...(profile.headline && { jobTitle: profile.headline }),
    ...(profile.bio && { description: profile.bio }),
    ...(profile.skills && {
      knowsAbout: profile.skills.map(skill => skill.label),
    }),
    ...(sameAs.length > 0 && { sameAs }),
    alumniOf: { '@type': 'EducationalOrganization', name: 'KFOKAM48' },
  }
}

export default async function PublicProfilePage({
  params,
}: {
  params: Params
}) {
  const { handle } = await params
  const profile = await findPublicProfile(handle)
  if (!profile) notFound()

  const ownerId = await findProfileOwnerId(profile.handle)
  const [t, format, actor, showcase] = await Promise.all([
    getTranslations('PublicProfile'),
    getFormatter(),
    getCurrentActor(),
    ownerId ? findPublicShowcase(ownerId) : Promise.resolve([]),
  ])
  const isOwner =
    actor !== null && (await findProfileHandle(actor.userId)) === profile.handle
  const initials = profile.name
    .split(/\s+/)
    .slice(0, 2)
    .map(part => part[0]?.toUpperCase() ?? '')
    .join('')

  return (
    <main id="main" className="hub-dot-grid min-h-screen px-4 py-24">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(personJsonLd(profile)).replace(
            /</g,
            '\\u003c'
          ),
        }}
      />
      <article className="mx-auto max-w-3xl space-y-6">
        {isOwner && (
          <div className="border-hub/60 bg-background/90 flex items-center justify-between gap-4 rounded-lg border border-dashed px-4 py-3 text-sm">
            <span>{t('ownerNotice')}</span>
            <Link
              href="/me/profile"
              className="flex items-center gap-1 font-medium underline-offset-4 hover:underline"
            >
              <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
              {t('edit')}
            </Link>
          </div>
        )}

        <header className="border-border bg-background/85 rounded-lg border border-dashed p-6 backdrop-blur-sm sm:p-8">
          <div className="flex flex-col gap-6 sm:flex-row sm:items-start">
            <div
              aria-hidden="true"
              className="bg-foreground text-background flex h-20 w-20 shrink-0 items-center justify-center rounded-sm font-mono text-2xl font-semibold"
            >
              {initials}
            </div>
            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                <h1 className="text-3xl font-bold tracking-tight">
                  {profile.name}
                </h1>
                <span className="text-muted-foreground flex items-center gap-1 font-mono text-xs">
                  <BadgeCheck
                    className="text-hub-ink h-4 w-4"
                    aria-hidden="true"
                  />
                  {t('verified')}
                </span>
              </div>
              {profile.headline && (
                <p className="mt-2 text-lg">{profile.headline}</p>
              )}
              <p className="text-muted-foreground mt-3 font-mono text-xs tracking-wide">
                {[
                  profile.matricule,
                  profile.batch && t('cohort', { batch: profile.batch }),
                  profile.specialization,
                ]
                  .filter(Boolean)
                  .join('  ·  ')}
              </p>
              <div className="mt-4 flex flex-wrap items-center gap-3">
                {profile.availability && (
                  <span
                    className={cn(
                      'rounded-sm px-2.5 py-1 font-mono text-xs',
                      profile.availability === 'open'
                        ? 'bg-hub text-hub-foreground'
                        : 'border-border border border-dashed'
                    )}
                  >
                    {t(`availability.${profile.availability}`)}
                  </span>
                )}
                {profile.location && (
                  <span className="text-muted-foreground flex items-center gap-1 text-sm">
                    <MapPin className="h-4 w-4" aria-hidden="true" />
                    {[profile.location.city, profile.location.country]
                      .filter(Boolean)
                      .join(', ')}
                  </span>
                )}
              </div>
            </div>
          </div>
          {!isOwner && (
            <div className="border-border mt-6 flex flex-wrap items-center justify-between gap-3 border-t border-dashed pt-5">
              <Link
                href={`/alumni/${profile.handle}/contact`}
                className="bg-hub text-hub-foreground hover:bg-hub/90 focus-visible:ring-ring/50 inline-flex h-10 items-center gap-2 rounded-sm px-4 font-mono text-xs tracking-wider uppercase outline-none focus-visible:ring-[3px]"
              >
                <Mail className="h-4 w-4" aria-hidden="true" />
                {t('contact')}
              </Link>
              <span className="text-muted-foreground text-xs">
                {t('contactHint')}
              </span>
            </div>
          )}
        </header>

        {profile.bio && (
          <Block title={t('about')}>
            <p className="leading-relaxed whitespace-pre-line">{profile.bio}</p>
          </Block>
        )}

        {showcase.length > 0 && (
          <Block title={t('projects')}>
            <ul className="grid gap-3 sm:grid-cols-2">
              {showcase.map(item => (
                <li
                  key={item.url}
                  className="border-border rounded-sm border border-dashed p-4"
                >
                  <a
                    href={item.url}
                    target="_blank"
                    rel="noopener noreferrer nofollow ugc"
                    className="flex items-center gap-1.5 font-mono text-sm font-medium underline-offset-4 hover:underline"
                  >
                    <span className="truncate">{item.title}</span>
                    <ExternalLink
                      className="h-3.5 w-3.5 shrink-0"
                      aria-hidden="true"
                    />
                  </a>
                  {item.description && (
                    <p className="text-muted-foreground mt-2 text-sm">
                      {item.description}
                    </p>
                  )}
                  <p className="text-muted-foreground mt-3 flex flex-wrap items-center gap-x-3 gap-y-1 font-mono text-[11px]">
                    <span className="border-border border px-1 uppercase">
                      GitHub
                    </span>
                    {item.language && <span>{item.language}</span>}
                    <span className="flex items-center gap-1">
                      <Star className="h-3 w-3" aria-hidden="true" />
                      {t('stars', { count: item.stars })}
                    </span>
                    {item.archived && <span>{t('archived')}</span>}
                    {item.homepage && (
                      <a
                        href={item.homepage}
                        target="_blank"
                        rel="noopener noreferrer nofollow ugc"
                        className="underline-offset-4 hover:underline"
                      >
                        {t('homepage')}
                      </a>
                    )}
                  </p>
                </li>
              ))}
            </ul>
          </Block>
        )}

        {profile.skills && (
          <Block title={t('skills')}>
            <ul className="flex flex-wrap gap-2">
              {profile.skills.map(skill => (
                <li
                  key={skill.slug}
                  className="border-border rounded-sm border border-dashed px-2.5 py-1 font-mono text-xs"
                >
                  {skill.label}
                </li>
              ))}
            </ul>
          </Block>
        )}

        {profile.openTo && (
          <Block title={t('openTo')}>
            <ul className="flex flex-wrap gap-2">
              {profile.openTo.map(item => (
                <li
                  key={item}
                  className="bg-muted rounded-sm px-2.5 py-1 font-mono text-xs"
                >
                  {t(`openToOptions.${item}`)}
                </li>
              ))}
            </ul>
          </Block>
        )}

        {profile.links && (
          <Block title={t('links')}>
            <ul className="space-y-2">
              {Object.entries(profile.links).map(([kind, url]) => (
                <li key={kind}>
                  <a
                    href={url}
                    target="_blank"
                    rel="noopener noreferrer nofollow ugc"
                    className="flex items-center gap-2 text-sm underline-offset-4 hover:underline"
                  >
                    <span className="text-muted-foreground w-20 font-mono text-xs uppercase">
                      {t(`linkLabels.${kind}`)}
                    </span>
                    <span className="truncate">
                      {url.replace(/^https:\/\//, '')}
                    </span>
                    <ExternalLink
                      className="h-3.5 w-3.5 shrink-0"
                      aria-hidden="true"
                    />
                  </a>
                </li>
              ))}
            </ul>
          </Block>
        )}

        <p className="text-muted-foreground flex flex-wrap items-center justify-center gap-x-4 gap-y-1 font-mono text-xs">
          <span>
            {t('updated', {
              date: format.dateTime(profile.updatedAt, { dateStyle: 'long' }),
            })}
          </span>
          {!isOwner && (
            <Link
              href={`/alumni/${profile.handle}/report`}
              className="hover:text-foreground inline-flex items-center gap-1 underline-offset-4 hover:underline"
            >
              <Flag className="h-3 w-3" aria-hidden="true" />
              {t('report')}
            </Link>
          )}
        </p>
      </article>
    </main>
  )
}

function Block({
  title,
  children,
}: {
  title: string
  children: React.ReactNode
}) {
  return (
    <section className="border-border bg-background/85 rounded-lg border border-dashed p-6 backdrop-blur-sm">
      <h2 className="text-muted-foreground mb-4 font-mono text-xs tracking-widest uppercase">
        {title}
      </h2>
      {children}
    </section>
  )
}
