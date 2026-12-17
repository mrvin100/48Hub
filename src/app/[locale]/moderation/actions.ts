'use server'

import {
  dismissReportAction,
  hideProfileAction,
  restoreProfileAction,
} from '@/modules/moderation'
import { grantModeratorAction, revokeModeratorAction } from '@/modules/identity'
import { dispatchEventsAfterResponse } from '@/app/_events/dispatch'

/** Hiding or restoring a profile also updates search and the universe. */
async function andPublish<T extends { ok: boolean }>(result: Promise<T>) {
  const value = await result
  if (value.ok) dispatchEventsAfterResponse()
  return value
}

export async function hideAndPublish(input: unknown) {
  return andPublish(hideProfileAction(input))
}

export async function restoreAndPublish(input: unknown) {
  return andPublish(restoreProfileAction(input))
}

export async function dismissReport(input: unknown) {
  return dismissReportAction(input)
}

export async function grantModerator(input: unknown) {
  return grantModeratorAction(input)
}

export async function revokeModerator(input: unknown) {
  return revokeModeratorAction(input)
}
