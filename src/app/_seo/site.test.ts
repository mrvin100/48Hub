import { describe, expect, it } from 'vitest'
import { buildRobots, buildSitemap, localized, sharePreview } from './site'

const BASE = 'https://48hub.test'

describe('localized', () => {
  it('puts French under /fr', () => {
    expect(localized('/')).toEqual({ en: '/', fr: '/fr' })
    expect(localized('/alumni')).toEqual({ en: '/alumni', fr: '/fr/alumni' })
  })
})

describe('buildSitemap', () => {
  const updatedAt = new Date('2026-12-01T00:00:00Z')
  const map = buildSitemap(BASE, [{ handle: 'k48-0001', updatedAt }])

  it('lists the public pages with their French alternates', () => {
    expect(map[0]).toMatchObject({
      url: BASE,
      alternates: { languages: { en: BASE, fr: `${BASE}/fr` } },
    })
    expect(map.map(entry => entry.url)).toContain(`${BASE}/universe`)
  })

  it('lists each public profile with its last change', () => {
    expect(map.at(-1)).toMatchObject({
      url: `${BASE}/alumni/k48-0001`,
      lastModified: updatedAt,
      alternates: { languages: { fr: `${BASE}/fr/alumni/k48-0001` } },
    })
  })

  it('leaves private pages and anchors out', () => {
    const urls = map.map(entry => entry.url).join(' ')
    expect(urls).not.toMatch(/login|\/me|moderation|#/)
  })
})

describe('buildRobots', () => {
  it('keeps private pages and forms out, in both languages', () => {
    const [rule] = [buildRobots(BASE).rules].flat()
    expect(rule.disallow).toEqual(
      expect.arrayContaining(['/me', '/fr/moderation', '/alumni/*/contact'])
    )
    expect(buildRobots(BASE).sitemap).toBe(`${BASE}/sitemap.xml`)
  })
})

describe('sharePreview', () => {
  it('points a French page at its French address and image', () => {
    const preview = sharePreview('fr', '/alumni', 'Annuaire', 'Les alumni')
    expect(preview.openGraph).toMatchObject({
      siteName: '48hub',
      url: '/fr/alumni',
      locale: 'fr_FR',
      images: ['/fr/opengraph-image'],
    })
    expect(preview.twitter.images).toEqual(['/fr/opengraph-image'])
  })

  it('keeps English pages at the root', () => {
    expect(
      sharePreview('en', '/alumni', 'Alumni', 'Alumni').openGraph.url
    ).toBe('/alumni')
  })
})
