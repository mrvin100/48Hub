import { describe, expect, it, vi } from 'vitest'
import { sendMail } from './send'

const message = { to: 'alumni@example.test', subject: 'Hello', text: 'Body' }

describe('sendMail', () => {
  it('does nothing without configuration', async () => {
    const fetch = vi.fn()
    vi.spyOn(console, 'info').mockImplementation(() => {})
    expect(await sendMail(message, { fetch })).toEqual({
      sent: false,
      reason: 'not-configured',
    })
    expect(fetch).not.toHaveBeenCalled()
  })

  it('posts the message to the provider', async () => {
    const fetch = vi.fn(async () => new Response('{}', { status: 200 }))
    const result = await sendMail(message, {
      apiKey: 'test-key',
      from: '48hub <noreply@example.test>',
      fetch,
    })
    expect(result).toEqual({ sent: true })
    const [, init] = fetch.mock.calls[0] as unknown as [string, RequestInit]
    expect(JSON.parse(init.body as string)).toMatchObject({
      to: ['alumni@example.test'],
      subject: 'Hello',
    })
  })

  it('throws when the provider refuses, so the send is retried', async () => {
    const fetch = vi.fn(async () => new Response('{}', { status: 500 }))
    await expect(
      sendMail(message, { apiKey: 'k', from: 'f', fetch })
    ).rejects.toThrow('500')
  })
})
