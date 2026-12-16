import 'server-only'
import { cache } from 'react'
import { defaultShowcaseDeps, publicShowcaseOf } from './services'
import { itemsOf } from './data/items'

/** The alumni's own list, hidden and unavailable items included. */
export const findOwnShowcase = (userId: string) => itemsOf(userId)

/** What visitors see of an alumni's work, read once per request. */
export const findPublicShowcase = cache((userId: string) =>
  publicShowcaseOf(defaultShowcaseDeps(), userId)
)
