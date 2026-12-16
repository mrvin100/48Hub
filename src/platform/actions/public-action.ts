import 'server-only'
import { headers } from 'next/headers'
import { createActionClient } from './action-client'
import { clientKeyFromHeaders } from './client-key'
import { createMemoryRateLimiter } from './rate-limit'

/** One limiter per server instance, shared by every action. */
export const rateLimiter = createMemoryRateLimiter()

/**
 * Builds Server Actions open to visitors who are not signed in, such as a
 * contact request. Actions for signed-in alumni use the client that the
 * identity module builds on the same createActionClient (sprint S1).
 */
export const publicAction = createActionClient({
  rateLimiter,
  resolveClientKey: async () => clientKeyFromHeaders(await headers()),
})
