import { describe, expect, it } from 'vitest'
import { parseIdentityConfig } from './config'

describe('parseIdentityConfig', () => {
  it('builds the API, keys and issuer URLs from the base URL', () => {
    const config = parseIdentityConfig({
      FORTYEIGHT_ID_URL: 'https://id.k48.test/',
      NODE_ENV: 'production',
    })

    expect(config).toMatchObject({
      apiUrl: 'https://id.k48.test/api/v1',
      jwksUrl: 'https://id.k48.test/.well-known/jwks.json',
      issuer: 'https://id.k48.test',
      secureCookies: true,
    })
  })

  it('treats empty optional settings as unset', () => {
    const config = parseIdentityConfig({
      FORTYEIGHT_ID_API_KEY: '',
      CRON_SECRET: '',
      FORTYEIGHT_ID_PORTAL_URL: '',
    })

    expect(config.apiKey).toBeUndefined()
    expect(config.cronSecret).toBeUndefined()
    expect(config.portalUrl).toBeUndefined()
  })

  it('rejects a cron secret that is too short', () => {
    expect(() => parseIdentityConfig({ CRON_SECRET: 'short' })).toThrow(
      /CRON_SECRET/
    )
  })
})
