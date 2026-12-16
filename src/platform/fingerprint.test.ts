import { describe, expect, it } from 'vitest'
import { fingerprint } from './fingerprint'

describe('fingerprint', () => {
  it('is stable, ignores case and spaces, and hides the value', () => {
    const a = fingerprint(' Sender@Example.test ', 'secret-a')
    expect(a).toBe(fingerprint('sender@example.test', 'secret-a'))
    expect(a).not.toContain('example')
    expect(a).toHaveLength(64)
  })

  it('changes with the key', () => {
    expect(fingerprint('x', 'secret-a')).not.toBe(fingerprint('x', 'secret-b'))
  })
})
