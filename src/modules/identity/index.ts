/**
 * identity module.
 *
 * Sign-in with 48ID over OpenID Connect (BFF session in httpOnly cookies),
 * verification of 48ID tokens with its public keys, a local copy of each
 * member's identity, and roles that only exist in 48hub.
 *
 * This file is the only entry point of the module: code outside
 * src/modules/identity imports from here, never from its internal folder.
 */
export type { HubActor } from './internal/domain/actor'
export {
  canManageModerators,
  canModerate,
  HUB_ROLES,
  type HubRole,
} from './internal/domain/roles'
export { IDENTITY_ERRORS } from './internal/fortyeight-id/client'
export { IDENTITY_EVENTS } from './internal/domain/events'
export { getCurrentActor } from './internal/session/current'
export {
  getMemberIdentity,
  getMemberNotificationEmail,
  type MemberIdentity,
} from './internal/members-api'
export { refreshSessionInProxy } from './internal/session/proxy'
export { requireActor, requireModerator } from './internal/guards'
export { userAction } from './internal/user-action'
export {
  beginSignIn,
  finishSignIn,
  type SignInFailure,
} from './internal/sign-in-flow'
export { signOut } from './internal/actions/sign-out'
export { runIdentitySync } from './internal/sync-route'
export { identityPortalUrl } from './internal/portal'
export { listModerators } from './internal/team'
export {
  grantModeratorAction,
  revokeModeratorAction,
} from './internal/actions/team'
