import 'server-only'
import { identityConfig } from './config'

/** Public URL of the 48ID portal, or null when it is not configured. */
export function identityPortalUrl(): string | null {
  return identityConfig().portalUrl ?? null
}
