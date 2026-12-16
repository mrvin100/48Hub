'use server'

import {
  linkRepo,
  moveShowcaseItem,
  removeShowcaseItem,
  setItemVisibility,
} from '@/modules/showcase'
import { dispatchEventsAfterResponse } from '@/app/_events/dispatch'

/** Each change to the showcase updates search right after the response. */
async function andPublish<T extends { ok: boolean }>(result: Promise<T>) {
  const value = await result
  if (value.ok) dispatchEventsAfterResponse()
  return value
}

export async function linkRepoAndPublish(input: unknown) {
  return andPublish(linkRepo(input))
}

export async function setVisibilityAndPublish(input: unknown) {
  return andPublish(setItemVisibility(input))
}

export async function moveAndPublish(input: unknown) {
  return andPublish(moveShowcaseItem(input))
}

export async function removeAndPublish(input: unknown) {
  return andPublish(removeShowcaseItem(input))
}
