import type { MetadataRoute } from 'next'
import { listPublicProfilesForSitemap } from '@/modules/discovery'
import { buildSitemap, siteUrl } from './_seo/site'

/** Rebuilt at most once an hour. */
export const revalidate = 3600

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  let profiles: { handle: string; updatedAt: Date }[] = []
  try {
    profiles = await listPublicProfilesForSitemap()
  } catch (error) {
    // Without the database (a build without DATABASE_URL), the sitemap
    // still lists the public pages.
    console.error('[sitemap] profiles unavailable', error)
  }
  return buildSitemap(siteUrl(), profiles)
}
