import 'server-only'
import type { EventHandlers } from '@/platform/events'
import {
  PROFILE_EVENTS,
  findPublicProfileByUser,
  listProfileUserIds,
  type PublicProfile,
} from '@/modules/profiles'
import { IDENTITY_EVENTS } from '@/modules/identity'
import { MODERATION_EVENTS } from '@/modules/moderation'
import {
  SHOWCASE_EVENTS,
  findPublicShowcase,
  type PublicShowcaseItem,
} from '@/modules/showcase'
import { toEntry, type DiscoveryEntry } from './domain/entry'
import { deleteEntriesExcept, deleteEntry, upsertEntry } from './data/entries'

export interface ProjectionDeps {
  findProfile: (userId: string) => Promise<PublicProfile | null>
  findShowcase: (userId: string) => Promise<PublicShowcaseItem[]>
  upsert: (entry: DiscoveryEntry) => Promise<unknown>
  remove: (userId: string) => Promise<void>
}

export const defaultProjectionDeps = (): ProjectionDeps => ({
  findProfile: findPublicProfileByUser,
  findShowcase: findPublicShowcase,
  upsert: upsertEntry,
  remove: deleteEntry,
})

/**
 * Brings one alumni's index entry in line with their public profile: added
 * or updated when there is something public to show, removed otherwise
 * (no profile, or not active in 48ID). Safe to run any number of times.
 */
export async function reprojectMember(
  deps: ProjectionDeps,
  userId: string
): Promise<'indexed' | 'removed'> {
  const profile = await deps.findProfile(userId)
  if (!profile) {
    await deps.remove(userId)
    return 'removed'
  }
  await deps.upsert(toEntry(userId, profile, await deps.findShowcase(userId)))
  return 'indexed'
}

const userIdOf = (payload: Record<string, unknown>) =>
  typeof payload.userId === 'string' ? payload.userId : null

/** What discovery does when a profile or a member changes. */
export function discoveryEventHandlers(
  deps: ProjectionDeps = defaultProjectionDeps()
): EventHandlers {
  const reproject = async ({
    payload,
  }: {
    payload: Record<string, unknown>
  }) => {
    const userId = userIdOf(payload)
    if (userId) await reprojectMember(deps, userId)
  }
  return {
    [PROFILE_EVENTS.PROFILE_CHANGED]: [reproject],
    [IDENTITY_EVENTS.MEMBER_CHANGED]: [reproject],
    [SHOWCASE_EVENTS.SHOWCASE_CHANGED]: [reproject],
    [MODERATION_EVENTS.PROFILE_HIDDEN]: [reproject],
    [MODERATION_EVENTS.PROFILE_RESTORED]: [reproject],
  }
}

/**
 * Rebuilds the whole index from the profiles. Runs every night as a safety
 * net, and fills the index the first time after the migration.
 */
export async function rebuildIndex(
  deps: ProjectionDeps = defaultProjectionDeps(),
  listUserIds: (after: string | null) => Promise<string[]> = listProfileUserIds,
  removeOthers: (keep: string[]) => Promise<void> = deleteEntriesExcept
) {
  const indexed: string[] = []
  let removed = 0
  let after: string | null = null
  for (;;) {
    const page: string[] = await listUserIds(after)
    if (page.length === 0) break
    for (const userId of page) {
      const outcome = await reprojectMember(deps, userId)
      if (outcome === 'indexed') indexed.push(userId)
      else removed++
    }
    after = page[page.length - 1]
  }
  await removeOthers(indexed)
  return { indexed: indexed.length, removed }
}
