'use server'

import { cookies } from 'next/headers'
import { z } from 'zod'
import { publicAction } from '@/platform/actions'
import { identityConfig } from '../config'
import { defaultDeps, signInWithPassword } from '../services'
import { writeSessionCookies } from '../session/cookies'

const signInInput = z.object({
  matricule: z.string().trim().min(1).max(50),
  password: z.string().min(1).max(100),
})

export type SignInResult =
  | {
      status: 'signed-in'
      /** Who signed in, so the app can prepare their 48hub space. */
      member: { userId: string; matricule: string; roles: string[] }
    }
  | { status: 'password-change-required'; portalUrl: string | null }

/**
 * Signs in with a 48ID matricule and password. Five attempts per minute per
 * client, on top of the lockout 48ID applies itself.
 */
export const signIn = publicAction({
  name: 'identity.sign-in',
  input: signInInput,
  rateLimit: { limit: 5, windowMs: 60_000 },
  handler: async ({ input }): Promise<SignInResult> => {
    const config = identityConfig()
    const outcome = await signInWithPassword(defaultDeps(), input)
    if (outcome.kind === 'password-change-required') {
      return {
        status: 'password-change-required',
        portalUrl: config.portalUrl ?? null,
      }
    }
    writeSessionCookies(await cookies(), outcome.tokens, config.secureCookies)
    return { status: 'signed-in', member: outcome.member }
  },
})
