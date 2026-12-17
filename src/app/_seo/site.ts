import type { MetadataRoute } from 'next'

/** The public address of 48hub, without a trailing slash. */
export const siteUrl = () =>
  (process.env.NEXT_PUBLIC_SITE_URL || 'https://48hub.vercel.app').replace(
    /\/$/,
    ''
  )

/** English lives at the root and French under /fr (localePrefix as-needed). */
export const localized = (path: string) => ({
  en: path,
  fr: path === '/' ? '/fr' : `/fr${path}`,
})

/**
 * Link preview of a public page (Open Graph and X cards): its own title,
 * description and localized address, with the site image. A page that sets
 * openGraph replaces the layout's, so the site name and image are repeated.
 */
export function sharePreview(
  locale: string,
  path: string,
  title: string,
  description: string
) {
  const image = `/${locale}/opengraph-image`
  return {
    openGraph: {
      type: 'website' as const,
      siteName: '48hub',
      locale: locale === 'fr' ? 'fr_FR' : 'en_US',
      title,
      description,
      url: locale === 'fr' ? localized(path).fr : path,
      images: [image],
    },
    twitter: {
      card: 'summary_large_image' as const,
      title,
      description,
      images: [image],
    },
  }
}

const PUBLIC_PAGES = [
  { path: '/', priority: 1, changeFrequency: 'weekly' },
  { path: '/alumni', priority: 0.9, changeFrequency: 'daily' },
  { path: '/universe', priority: 0.8, changeFrequency: 'daily' },
  { path: '/privacy', priority: 0.3, changeFrequency: 'monthly' },
] as const

/**
 * The sitemap: the public pages and every public profile, each with its
 * French alternate. Private pages (sign-in, my space, moderation, forms)
 * stay out.
 */
export function buildSitemap(
  base: string,
  profiles: { handle: string; updatedAt: Date }[],
  now = new Date()
): MetadataRoute.Sitemap {
  const entry = (
    path: string,
    lastModified: Date,
    changeFrequency: 'daily' | 'weekly' | 'monthly',
    priority: number
  ) => {
    const { en, fr } = localized(path)
    return {
      url: `${base}${en === '/' ? '' : en}`,
      lastModified,
      changeFrequency,
      priority,
      alternates: {
        languages: { en: `${base}${en === '/' ? '' : en}`, fr: `${base}${fr}` },
      },
    }
  }
  return [
    ...PUBLIC_PAGES.map(page =>
      entry(page.path, now, page.changeFrequency, page.priority)
    ),
    ...profiles.map(profile =>
      entry(
        `/alumni/${encodeURIComponent(profile.handle)}`,
        profile.updatedAt,
        'weekly',
        0.7
      )
    ),
  ]
}

/** Pages that search engines should not crawl, in both languages. */
export const PRIVATE_PATHS = ['/me', '/login', '/moderation']

export function buildRobots(base: string): MetadataRoute.Robots {
  return {
    rules: [
      {
        userAgent: '*',
        allow: '/',
        disallow: [
          '/api/',
          ...PRIVATE_PATHS,
          ...PRIVATE_PATHS.map(path => `/fr${path}`),
          '/alumni/*/contact',
          '/alumni/*/report',
          '/fr/alumni/*/contact',
          '/fr/alumni/*/report',
        ],
      },
    ],
    sitemap: `${base}/sitemap.xml`,
    host: base,
  }
}
