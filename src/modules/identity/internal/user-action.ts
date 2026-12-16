import 'server-only'
import { headers } from 'next/headers'
import {
  clientKeyFromHeaders,
  createActionClient,
  rateLimiter,
} from '@/platform/actions'
import type { HubActor } from './domain/actor'
import { getCurrentActor } from './session/current'

/**
 * Builds Server Actions for signed-in alumni. The handler receives the actor;
 * anonymous calls fail with UNAUTHENTICATED before it runs.
 */
export const userAction = createActionClient<HubActor | null>({
  resolveActor: getCurrentActor,
  requireActor: true,
  rateLimiter,
  resolveClientKey: async () => clientKeyFromHeaders(await headers()),
})
