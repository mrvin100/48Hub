import 'server-only'
import { countNew, inboxOf } from './data/requests'

/** The alumni's contact requests, newest first, spam left out. */
export const findInbox = (userId: string) => inboxOf(userId)

/** How many requests the alumni has not opened yet. */
export const countNewRequests = (userId: string) => countNew(userId)
