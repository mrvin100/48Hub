import { describe, expect, it } from 'vitest'
import { contactInputSchema, looksAutomated, MIN_FILL_MS } from './request'

const NOW = 1_800_000_000_000

describe('looksAutomated', () => {
  it('lets a person through', () => {
    expect(looksAutomated({ startedAt: NOW - 20_000 }, NOW)).toBe(false)
  })

  it('catches the hidden field', () => {
    expect(
      looksAutomated({ startedAt: NOW - 20_000, website: 'x.io' }, NOW)
    ).toBe(true)
  })

  it('catches a form sent too fast or from a stale page', () => {
    expect(looksAutomated({ startedAt: NOW - MIN_FILL_MS + 1 }, NOW)).toBe(true)
    expect(
      looksAutomated({ startedAt: NOW - 2 * 24 * 60 * 60 * 1000 }, NOW)
    ).toBe(true)
  })
})

describe('contactInputSchema', () => {
  const valid = {
    handle: 'k48-0001',
    name: 'Awa Diallo',
    email: 'Awa@Example.com ',
    organization: '',
    kind: 'recruitment',
    message: 'Nous recrutons une développeuse full stack à Douala.',
    consent: true,
    startedAt: NOW,
  }

  it('normalizes the email and an empty organization', () => {
    const parsed = contactInputSchema.parse(valid)
    expect(parsed.email).toBe('awa@example.com')
    expect(parsed.organization).toBeNull()
  })

  it('requires consent and a real message', () => {
    expect(
      contactInputSchema.safeParse({ ...valid, consent: false }).success
    ).toBe(false)
    expect(
      contactInputSchema.safeParse({ ...valid, message: 'Salut' }).success
    ).toBe(false)
  })
})
