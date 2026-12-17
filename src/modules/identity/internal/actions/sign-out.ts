'use server'

import { cookies, headers } from 'next/headers'
import { z } from 'zod'
import { publicAction } from '@/platform/actions'
import { identityConfig } from '../config'
import { endSessionUrl } from '../oidc'
import { defaultDeps } from '../services'
import { clearSessionCookies, readSessionCookies } from '../session/cookies'

/** This site's address, as the browser reached it. */
async function siteOrigin(): Promise<string | null> {
  const list = await headers()
  const host = list.get('x-forwarded-host') ?? list.get('host')
  if (!host) return null
  const proto =
    list.get('x-forwarded-proto') ??
    (host.startsWith('localhost') || host.startsWith('127.') ? 'http' : 'https')
  return `${proto.split(',')[0].trim()}://${host.split(',')[0].trim()}`
}

/**
 * Ends the 48hub session and revokes its refresh token in 48ID. It also
 * returns the 48ID page that ends the 48ID session, so the next sign-in asks
 * for the password again; the browser goes there and comes back home.
 */
export const signOut = publicAction({
  name: 'identity.sign-out',
  input: z.object({}).optional(),
  handler: async () => {
    const config = identityConfig()
    const store = await cookies()
    const { refreshToken, idToken } = readSessionCookies(
      store,
      config.secureCookies
    )
    clearSessionCookies(store, config.secureCookies)
    if (refreshToken && config.oidc) {
      await defaultDeps()
        .client.revoke(refreshToken)
        .catch(error => console.error('[identity] 48ID revoke failed', error))
    }

    let redirectTo: string | null = null
    if (idToken && config.oidc) {
      const origin = config.oidc.redirectUri
        ? new URL(config.oidc.redirectUri).origin
        : await siteOrigin()
      if (origin) {
        redirectTo = endSessionUrl(config.oidc, {
          idToken,
          postLogoutRedirectUri: `${origin}/`,
        })
      }
    }
    return { status: 'signed-out' as const, redirectTo }
  },
})
