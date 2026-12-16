'use server'

import { signIn } from '@/modules/identity'
import { ensureOwnProfile } from '@/modules/profiles'
import { dispatchEventsAfterResponse } from '@/app/_events/dispatch'

/**
 * Signs in with 48ID, then gives an alumni their 48hub profile the first
 * time. A failure to create the profile does not block the sign-in: the
 * alumni pages create it again on the next visit.
 */
export async function signInToHub(input: unknown) {
  const result = await signIn(input)
  if (result.ok && result.data.status === 'signed-in') {
    await ensureOwnProfile(result.data.member).catch(error =>
      console.error('[login] could not create the profile', error)
    )
    dispatchEventsAfterResponse()
  }
  return result
}
