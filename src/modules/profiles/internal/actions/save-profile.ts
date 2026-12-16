'use server'

import { revalidatePath } from 'next/cache'
import { userAction } from '@/modules/identity'
import { profileInputSchema } from '../domain/profile'
import { defaultProfileDeps, saveOwnProfile } from '../services'

/**
 * Saves the signed-in alumni's profile. Ten saves a minute is more than a
 * person needs and keeps scripts out.
 */
export const saveProfile = userAction({
  name: 'profiles.save',
  input: profileInputSchema,
  rateLimit: { limit: 10, windowMs: 60_000 },
  handler: async ({ input, actor }) => {
    const result = await saveOwnProfile(defaultProfileDeps(), actor!, input)
    // Covers the new address and the old one when the handle changed.
    revalidatePath('/[locale]/alumni/[handle]', 'page')
    return result
  },
})
