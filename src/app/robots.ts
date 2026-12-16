import type { MetadataRoute } from 'next'
import { buildRobots, siteUrl } from './_seo/site'

export default function robots(): MetadataRoute.Robots {
  return buildRobots(siteUrl())
}
