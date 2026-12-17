import { describe, expect, it } from 'vitest'
import { retentionCutoff } from './retention'

describe('retentionCutoff', () => {
  it('goes back twelve months by default', () => {
    expect(
      retentionCutoff(new Date('2026-12-17T03:00:00Z')).toISOString()
    ).toBe('2025-12-17T03:00:00.000Z')
  })
})
