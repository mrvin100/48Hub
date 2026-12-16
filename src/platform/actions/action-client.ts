import { z } from 'zod'
import {
  AppError,
  ERROR_CODES,
  type ErrorCode,
  type FieldErrors,
} from './errors'
import type { RateLimiter, RateLimitRule } from './rate-limit'

export type ActionResult<T> =
  | { ok: true; data: T }
  | {
      ok: false
      error: { code: ErrorCode; message: string; fieldErrors?: FieldErrors }
    }

/** Who is calling. The identity module provides it from the 48ID session. */
export interface Actor {
  userId: string
  roles: readonly string[]
}

export interface ActionClientOptions<TActor extends Actor | null> {
  /**
   * Resolves the caller. When `requireActor` is true and this returns null,
   * the action fails with UNAUTHENTICATED before its handler runs.
   */
  resolveActor?: () => Promise<TActor>
  requireActor?: boolean
  /** Key used for rate limiting when there is no actor, such as the IP. */
  resolveClientKey?: () => Promise<string>
  rateLimiter?: RateLimiter
  /** Logs unexpected errors. Defaults to console.error. */
  onUnexpectedError?: (error: unknown, actionName: string) => void
}

export interface ActionDefinition<TSchema extends z.ZodTypeAny, TActor, TData> {
  name: string
  input: TSchema
  rateLimit?: RateLimitRule
  handler: (args: { input: z.infer<TSchema>; actor: TActor }) => Promise<TData>
}

const fail = (
  code: ErrorCode,
  message: string,
  fieldErrors?: FieldErrors
): ActionResult<never> => ({ ok: false, error: { code, message, fieldErrors } })

/**
 * Builds Server Actions that all follow the same steps, so no action is
 * written without them:
 *
 * 1. resolve the caller and refuse anonymous calls when required,
 * 2. apply the rate limit, per caller or per client key,
 * 3. validate the input with zod,
 * 4. run the handler and turn errors into an ActionResult.
 *
 * Expected failures are thrown as AppError; anything else is logged and
 * returned as INTERNAL_ERROR, so stack traces and SQL never reach the client.
 */
export function createActionClient<TActor extends Actor | null = null>(
  options: ActionClientOptions<TActor> = {}
) {
  const {
    resolveActor = async () => null as TActor,
    requireActor = false,
    resolveClientKey = async () => 'anonymous',
    rateLimiter,
    onUnexpectedError = (error, name) =>
      console.error(`[action:${name}] unexpected error`, error),
  } = options

  return function defineAction<TSchema extends z.ZodTypeAny, TData>(
    definition: ActionDefinition<TSchema, TActor, TData>
  ) {
    return async (rawInput: unknown): Promise<ActionResult<TData>> => {
      try {
        const actor = await resolveActor()
        if (requireActor && !actor) {
          return fail(ERROR_CODES.UNAUTHENTICATED, 'Sign in to continue')
        }

        if (rateLimiter && definition.rateLimit) {
          const who = actor?.userId ?? (await resolveClientKey())
          const allowed = rateLimiter.consume(
            `${definition.name}:${who}`,
            definition.rateLimit
          )
          if (!allowed) {
            return fail(
              ERROR_CODES.RATE_LIMITED,
              'Too many requests, try again in a moment'
            )
          }
        }

        const parsed = definition.input.safeParse(rawInput)
        if (!parsed.success) {
          return fail(
            ERROR_CODES.VALIDATION_ERROR,
            'Some fields are not valid',
            parsed.error.flatten().fieldErrors as FieldErrors
          )
        }

        const data = await definition.handler({ input: parsed.data, actor })
        return { ok: true, data }
      } catch (error) {
        if (error instanceof AppError) {
          return fail(error.code, error.message, error.fieldErrors)
        }
        onUnexpectedError(error, definition.name)
        return fail(ERROR_CODES.INTERNAL_ERROR, 'Something went wrong')
      }
    }
  }
}
