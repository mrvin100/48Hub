import 'server-only'
import { cache } from 'react'
import { cookies } from 'next/headers'
import { identityConfig } from '../config'
import type { HubActor } from '../domain/actor'
import { actorFromToken, defaultDeps, defaultHubRoles } from '../services'
import { readSessionCookies } from './cookies'

/**
 * The signed-in alumni for this request, or null. Read once per request.
 *
 * The proxy refreshes an expired access token before the page renders, so
 * an expired token here means the session has really ended.
 */
export const getCurrentActor = cache(async (): Promise<HubActor | null> => {
  const config = identityConfig()
  const { accessToken } = readSessionCookies(
    await cookies(),
    config.secureCookies
  )
  if (!accessToken) return null
  return actorFromToken(accessToken, {
    verify: defaultDeps().verify,
    hubRoles: defaultHubRoles,
  })
})
