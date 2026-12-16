'use server'

import { saveProfile } from '@/modules/profiles'
import { dispatchEventsAfterResponse } from '@/app/_events/dispatch'

/** Saves the profile, then updates search and the universe right away. */
export async function saveProfileAndPublish(input: unknown) {
  const result = await saveProfile(input)
  if (result.ok) dispatchEventsAfterResponse()
  return result
}
