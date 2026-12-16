import { describe, expect, it, vi } from 'vitest'
import { AppError } from '@/platform/actions'
import type { ContactInput } from './domain/request'
import {
  contactEventHandlers,
  notificationMail,
  sendContactRequest,
  type SendDeps,
} from './services'

vi.mock('@/modules/profiles', () => ({}))
vi.mock('@/modules/identity', () => ({}))
vi.mock('@/modules/moderation', () => ({}))
vi.mock('./data/requests', () => ({}))

const NOW = 1_800_000_000_000
const ALUMNI = '00000000-0000-4000-8000-000000000001'

const input: ContactInput = {
  handle: 'k48-0001',
  name: 'Awa Diallo',
  email: 'awa@example.com',
  organization: 'Kmer Tech',
  kind: 'recruitment',
  message: 'Nous recrutons une développeuse full stack à Douala.',
  consent: true,
  startedAt: NOW - 30_000,
}

const deps = (overrides: Partial<SendDeps> = {}): SendDeps => ({
  now: () => NOW,
  recipientOf: async () => ALUMNI,
  fingerprint: value => `fp(${value})`,
  isBlocked: async () => false,
  counts: async () => ({ perSender: 0, perClient: 0, samePair: 0 }),
  insert: vi.fn(async () => {}),
  ...overrides,
})

describe('sendContactRequest', () => {
  it('stores the request with fingerprints, not the IP', async () => {
    const d = deps()
    await expect(sendContactRequest(d, input, '10.0.0.1')).resolves.toEqual({
      sent: true,
    })
    expect(d.insert).toHaveBeenCalledWith(
      expect.objectContaining({
        recipientId: ALUMNI,
        senderEmail: 'awa@example.com',
        senderFingerprint: 'fp(email:awa@example.com)',
        clientFingerprint: 'fp(ip:10.0.0.1)',
      })
    )
  })

  it('refuses a profile that is not public', async () => {
    await expect(
      sendContactRequest(deps({ recipientOf: async () => null }), input, 'k')
    ).rejects.toMatchObject({ code: 'NOT_FOUND' })
  })

  it('answers bots and blocked senders like anyone, and stores nothing', async () => {
    const bot = deps()
    await sendContactRequest(bot, { ...input, website: 'spam.io' }, 'k')
    expect(bot.insert).not.toHaveBeenCalled()

    const blocked = deps({ isBlocked: async () => true })
    await expect(sendContactRequest(blocked, input, 'k')).resolves.toEqual({
      sent: true,
    })
    expect(blocked.insert).not.toHaveBeenCalled()
  })

  it('refuses a second request to the same alumni within a week', async () => {
    const error = await sendContactRequest(
      deps({
        counts: async () => ({ perSender: 1, perClient: 1, samePair: 1 }),
      }),
      input,
      'k'
    ).catch(e => e)
    expect(error).toBeInstanceOf(AppError)
    expect(error).toMatchObject({
      code: 'CONFLICT',
      fieldErrors: { form: ['already_sent'] },
    })
  })

  it('applies the daily limits', async () => {
    await expect(
      sendContactRequest(
        deps({
          counts: async () => ({ perSender: 3, perClient: 3, samePair: 0 }),
        }),
        input,
        'k'
      )
    ).rejects.toMatchObject({ code: 'RATE_LIMITED' })
  })
})

describe('notificationMail', () => {
  it('names the sender without the message or their email', () => {
    const mail = notificationMail(
      'alumni@example.com',
      { senderName: 'Awa Diallo', organization: 'Kmer Tech' },
      'https://48hub.test/me/requests'
    )
    expect(mail.to).toBe('alumni@example.com')
    expect(mail.text).toContain('Awa Diallo (Kmer Tech)')
    expect(mail.text).toContain('https://48hub.test/me/requests')
    expect(mail.text).not.toContain('awa@example.com')
    expect(mail.text).not.toContain(input.message)
  })
})

describe('contactEventHandlers', () => {
  const request = {
    recipientId: ALUMNI,
    senderName: 'Awa Diallo',
    organization: null,
    status: 'new' as const,
  }

  const run = async (overrides: Record<string, unknown> = {}) => {
    const send = vi.fn(async () => ({ sent: true }))
    const handlers = contactEventHandlers({
      find: vi.fn(async () => request) as never,
      emailOf: async () => 'alumni@example.com',
      send,
      siteUrl: 'https://48hub.test',
      ...overrides,
    })
    const [handler] = handlers['contact.requested']
    await handler({
      id: 'e1',
      type: 'contact.requested',
      payload: { requestId: 'r1', recipientId: ALUMNI },
    } as never)
    return send
  }

  it('emails the alumni once the request is stored', async () => {
    const send = await run()
    expect(send).toHaveBeenCalledWith(
      expect.objectContaining({ to: 'alumni@example.com' })
    )
  })

  it('stays quiet without an email or for spam', async () => {
    expect(await run({ emailOf: async () => null })).not.toHaveBeenCalled()
    expect(
      await run({ find: async () => ({ ...request, status: 'spam' }) })
    ).not.toHaveBeenCalled()
  })
})
