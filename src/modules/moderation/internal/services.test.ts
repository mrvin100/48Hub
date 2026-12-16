import { describe, expect, it, vi } from 'vitest'
import { fileReport, type ReportDeps } from './services'

vi.mock('./data/moderation', () => ({}))

const ALUMNI = '00000000-0000-4000-8000-000000000001'

const deps = (recent: number): ReportDeps => ({
  countRecent: vi.fn(async () => recent),
  insert: vi.fn(async () => {}),
  fingerprint: value => `fp(${value})`,
})

const report = (userId: string | null) => ({
  target: 'profile' as const,
  targetUserId: ALUMNI,
  targetRef: 'k48-0001',
  reason: 'fake' as const,
  details: null,
  reporter: { userId, clientKey: '10.0.0.1' },
})

describe('fileReport', () => {
  it('stores the report under a fingerprint of the reporter', async () => {
    const d = deps(0)
    await expect(fileReport(d, report(null))).resolves.toEqual({
      received: true,
    })
    expect(d.insert).toHaveBeenCalledWith(
      expect.objectContaining({
        reporterFingerprint: 'fp(ip:10.0.0.1)',
        reporterUserId: null,
      })
    )
  })

  it('uses the account of a signed-in reporter', async () => {
    const d = deps(0)
    await fileReport(d, report('member-1'))
    expect(d.insert).toHaveBeenCalledWith(
      expect.objectContaining({ reporterFingerprint: 'fp(member-1)' })
    )
  })

  it('accepts a repeat within a day without storing it again', async () => {
    const d = deps(1)
    await expect(fileReport(d, report(null))).resolves.toEqual({
      received: true,
    })
    expect(d.insert).not.toHaveBeenCalled()
  })
})
