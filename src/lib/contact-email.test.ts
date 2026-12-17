import { afterEach, describe, expect, it, vi } from 'vitest'
import { contactEmail } from './contact-email'

describe('contactEmail', () => {
  afterEach(() => {
    vi.unstubAllEnvs()
  })

  it('reads NEXT_PUBLIC_CONTACT_EMAIL', () => {
    vi.stubEnv('NEXT_PUBLIC_CONTACT_EMAIL', ' team@k48.io ')
    expect(contactEmail()).toBe('team@k48.io')
  })

  it('falls back to the current address when the variable is empty', () => {
    vi.stubEnv('NEXT_PUBLIC_CONTACT_EMAIL', '')
    expect(contactEmail()).toBe('mailtoteam48@gmail.com')
  })
})
