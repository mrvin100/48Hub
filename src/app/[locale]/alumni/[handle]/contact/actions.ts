'use server'

import { sendContact } from '@/modules/contact'
import { dispatchEventsAfterResponse } from '@/app/_events/dispatch'

/** Sends the request, then notifies the alumni right after the response. */
export async function sendContactAndNotify(input: unknown) {
  const result = await sendContact(input)
  if (result.ok) dispatchEventsAfterResponse()
  return result
}
