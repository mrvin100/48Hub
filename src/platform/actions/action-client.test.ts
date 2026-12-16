import { describe, expect, it, vi } from 'vitest'
import { z } from 'zod'
import { createActionClient, type Actor } from './action-client'
import { AppError, ERROR_CODES } from './errors'
import { createMemoryRateLimiter } from './rate-limit'

const input = z.object({ name: z.string().min(2) })
const alumni: Actor = { userId: 'user-1', roles: ['ALUMNI'] }

describe('createActionClient', () => {
  it('validates the input and returns the handler result', async () => {
    const action = createActionClient()({
      name: 'greet',
      input,
      handler: async ({ input }) => `Hello ${input.name}`,
    })

    await expect(action({ name: 'Ada' })).resolves.toEqual({
      ok: true,
      data: 'Hello Ada',
    })
  })

  it('returns field errors and skips the handler on invalid input', async () => {
    const handler = vi.fn()
    const action = createActionClient()({ name: 'greet', input, handler })

    const result = await action({ name: 'A' })

    expect(result.ok).toBe(false)
    if (!result.ok) {
      expect(result.error.code).toBe(ERROR_CODES.VALIDATION_ERROR)
      expect(result.error.fieldErrors?.name).toHaveLength(1)
    }
    expect(handler).not.toHaveBeenCalled()
  })

  it('refuses anonymous callers when an actor is required', async () => {
    const handler = vi.fn()
    const action = createActionClient<Actor | null>({
      resolveActor: async () => null,
      requireActor: true,
    })({ name: 'update-profile', input, handler })

    const result = await action({ name: 'Ada' })

    expect(result).toMatchObject({
      ok: false,
      error: { code: ERROR_CODES.UNAUTHENTICATED },
    })
    expect(handler).not.toHaveBeenCalled()
  })

  it('passes the actor to the handler', async () => {
    const action = createActionClient<Actor | null>({
      resolveActor: async () => alumni,
      requireActor: true,
    })({
      name: 'whoami',
      input: z.object({}),
      handler: async ({ actor }) => actor?.userId,
    })

    await expect(action({})).resolves.toEqual({ ok: true, data: 'user-1' })
  })

  it('rate-limits per actor, or per client key when anonymous', async () => {
    const defineAction = createActionClient({
      rateLimiter: createMemoryRateLimiter(() => 0),
      resolveClientKey: async () => '203.0.113.7',
    })
    const action = defineAction({
      name: 'contact',
      input: z.object({}),
      rateLimit: { limit: 1, windowMs: 60_000 },
      handler: async () => 'sent',
    })

    await expect(action({})).resolves.toEqual({ ok: true, data: 'sent' })
    await expect(action({})).resolves.toMatchObject({
      ok: false,
      error: { code: ERROR_CODES.RATE_LIMITED },
    })
  })

  it('returns the code and message of an AppError', async () => {
    const action = createActionClient()({
      name: 'find',
      input: z.object({}),
      handler: async () => {
        throw new AppError(ERROR_CODES.NOT_FOUND, 'Profile not found')
      },
    })

    await expect(action({})).resolves.toEqual({
      ok: false,
      error: { code: 'NOT_FOUND', message: 'Profile not found' },
    })
  })

  it('hides unexpected errors behind INTERNAL_ERROR and logs them', async () => {
    const onUnexpectedError = vi.fn()
    const action = createActionClient({ onUnexpectedError })({
      name: 'crash',
      input: z.object({}),
      handler: async () => {
        throw new Error('relation "users" does not exist')
      },
    })

    const result = await action({})

    expect(result).toEqual({
      ok: false,
      error: { code: 'INTERNAL_ERROR', message: 'Something went wrong' },
    })
    expect(onUnexpectedError).toHaveBeenCalledWith(expect.any(Error), 'crash')
  })
})
