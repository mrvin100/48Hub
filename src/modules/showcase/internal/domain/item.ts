import { z } from 'zod'

/** Where a piece of work comes from. LP48 import comes later. */
export const SHOWCASE_SOURCES = ['github', 'lp48'] as const
export type ShowcaseSource = (typeof SHOWCASE_SOURCES)[number]

/** How many pieces of work an alumni can link. */
export const MAX_ITEMS = 8

/** One linked piece of work, as the alumni manages it. */
export interface ShowcaseItem {
  id: string
  source: ShowcaseSource
  url: string
  title: string
  description: string | null
  language: string | null
  stars: number
  topics: string[]
  homepage: string | null
  pushedAt: Date | null
  archived: boolean
  /** The alumni shows it on their public page. */
  visible: boolean
  /** The source still has it, as of the last sync. */
  available: boolean
  position: number
}

/** What visitors see of a piece of work. */
export type PublicShowcaseItem = Omit<
  ShowcaseItem,
  'id' | 'visible' | 'available' | 'position'
>

export function toPublicItem(item: ShowcaseItem): PublicShowcaseItem {
  return {
    source: item.source,
    url: item.url,
    title: item.title,
    description: item.description,
    language: item.language,
    stars: item.stars,
    topics: [...item.topics],
    homepage: item.homepage,
    pushedAt: item.pushedAt,
    archived: item.archived,
  }
}

/** Only visible work that the source still has reaches visitors. */
export function publicItems(items: readonly ShowcaseItem[]) {
  return [...items]
    .filter(item => item.visible && item.available)
    .sort((a, b) => a.position - b.position)
    .map(toPublicItem)
}

export const itemIdSchema = z.uuid()
