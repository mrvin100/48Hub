import 'server-only'
import { getLocale } from 'next-intl/server'
import { redirect } from '@/i18n/routing'
import { canModerate } from './domain/roles'
import type { HubActor } from './domain/actor'
import { getCurrentActor } from './session/current'

/**
 * For pages that need a signed-in alumni: returns the actor, or sends the
 * visitor to the sign-in page and back to `next` afterwards.
 */
export async function requireActor(next: string): Promise<HubActor> {
  const actor = await getCurrentActor()
  if (actor) return actor
  const locale = await getLocale()
  return redirect({
    href: { pathname: '/login', query: { next } },
    locale,
  })
}

export async function requireModerator(next: string): Promise<HubActor> {
  const actor = await requireActor(next)
  if (canModerate(actor.roles)) return actor
  const locale = await getLocale()
  return redirect({ href: '/', locale })
}
