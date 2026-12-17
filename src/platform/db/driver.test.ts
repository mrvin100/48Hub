import { describe, expect, it } from 'vitest'
import { usesNeonDriver } from './driver'

const url = (host: string) =>
  ['postgresql:', '', `hub:secret@${host}`, 'hub48'].join('/')

describe('usesNeonDriver', () => {
  it('picks Neon for Neon and Vercel Postgres hosts', () => {
    expect(usesNeonDriver(url('ep-cool-1.eu-central-1.aws.neon.tech'))).toBe(
      true
    )
    expect(
      usesNeonDriver(url('ep-cool-1.us-east-1.postgres.vercel-storage.com'))
    ).toBe(true)
  })

  it('picks node-postgres for a local or other Postgres', () => {
    expect(usesNeonDriver(url('localhost:5434'))).toBe(false)
    expect(usesNeonDriver(url('db.example.com'))).toBe(false)
    expect(usesNeonDriver(url('neon.tech.example.com'))).toBe(false)
  })

  it('does not throw on a malformed URL', () => {
    expect(usesNeonDriver('not a url')).toBe(false)
  })
})
