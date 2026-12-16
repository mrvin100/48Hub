import { describe, expect, it } from 'vitest'
import { parseServerEnv } from './env'

const DATABASE_URL = ['postgres:', '', 'user@host', 'db'].join('/')

describe('parseServerEnv', () => {
  it('accepts a complete environment and fills defaults', () => {
    const env = parseServerEnv({ DATABASE_URL })

    expect(env.DATABASE_URL).toBe(DATABASE_URL)
    expect(env.NODE_ENV).toBe('development')
    expect(env.NEXT_PUBLIC_SITE_URL).toBe('http://localhost:3000')
  })

  it('lists every invalid variable in one error', () => {
    expect(() =>
      parseServerEnv({ NODE_ENV: 'staging', NEXT_PUBLIC_SITE_URL: 'nope' })
    ).toThrowError(/DATABASE_URL[\s\S]*NODE_ENV|NODE_ENV[\s\S]*DATABASE_URL/)
  })
})
