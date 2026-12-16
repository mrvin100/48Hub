'use server'

import { cookies } from 'next/headers'
import { z } from 'zod'
import { publicAction } from '@/platform/actions'
import { identityConfig } from '../config'
import { defaultDeps } from '../services'
import { clearSessionCookies, readSessionCookies } from '../session/cookies'

/** Ends the 48hub session and revokes its refresh token in 48ID. */
export const signOut = publicAction({
  name: 'identity.sign-out',
  input: z.object({}).optional(),
  handler: async () => {
    const config = identityConfig()
    const store = await cookies()
    const { refreshToken } = readSessionCookies(store, config.secureCookies)
    clearSessionCookies(store, config.secureCookies)
    if (refreshToken) {
      await defaultDeps()
        .client.logout(refreshToken)
        .catch(error => console.error('[identity] 48ID logout failed', error))
    }
    return { status: 'signed-out' as const }
  },
})
