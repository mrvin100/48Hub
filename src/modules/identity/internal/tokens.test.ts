import { beforeAll, describe, expect, it } from 'vitest'
import {
  createLocalJWKSet,
  exportJWK,
  generateKeyPair,
  SignJWT,
  type JWTVerifyGetKey,
} from 'jose'
import { verifyAccessToken, verifyIdToken } from './tokens'

const ISSUER = 'https://id.k48.test'
let privateKey: CryptoKey
let keys: JWTVerifyGetKey

beforeAll(async () => {
  const pair = await generateKeyPair('RS256', { extractable: true })
  privateKey = pair.privateKey
  const jwk = await exportJWK(pair.publicKey)
  keys = createLocalJWKSet({ keys: [{ ...jwk, alg: 'RS256' }] })
})

function token(claims: Record<string, unknown>, expiresIn = '15m') {
  return new SignJWT(claims)
    .setProtectedHeader({ alg: 'RS256' })
    .setIssuer(ISSUER)
    .setSubject('7f9c2b1e-1111-4a5b-9c3d-123456789abc')
    .setIssuedAt()
    .setExpirationTime(expiresIn)
    .sign(privateKey)
}

const alumni = {
  matricule: 'K48-B1-12',
  name: 'Ada Ndiaye',
  role: 'ROLE_STUDENT',
  batch: 'B1',
}

describe('verifyAccessToken', () => {
  it('accepts a 48ID token and reads its claims', async () => {
    const result = await verifyAccessToken(await token(alumni), {
      keys,
      issuer: ISSUER,
    })

    expect(result).toMatchObject({
      valid: true,
      claims: {
        userId: '7f9c2b1e-1111-4a5b-9c3d-123456789abc',
        matricule: 'K48-B1-12',
        name: 'Ada Ndiaye',
        batch: 'B1',
        roles: ['STUDENT'],
      },
    })
  })

  it('reports an expired token as expired', async () => {
    const expired = await token(alumni, '-1m')
    await expect(
      verifyAccessToken(expired, { keys, issuer: ISSUER })
    ).resolves.toEqual({ valid: false, reason: 'expired' })
  })

  it('refuses a token from another issuer', async () => {
    await expect(
      verifyAccessToken(await token(alumni), {
        keys,
        issuer: 'https://evil.test',
      })
    ).resolves.toEqual({ valid: false, reason: 'invalid' })
  })

  it('refuses a token signed with a shared secret', async () => {
    const forged = await new SignJWT(alumni)
      .setProtectedHeader({ alg: 'HS256' })
      .setIssuer(ISSUER)
      .setSubject('someone')
      .setExpirationTime('15m')
      .sign(new TextEncoder().encode('a-guessable-shared-secret-value'))

    await expect(
      verifyAccessToken(forged, { keys, issuer: ISSUER })
    ).resolves.toEqual({ valid: false, reason: 'invalid' })
  })

  it('refuses a token without a matricule', async () => {
    const { matricule: _omit, ...rest } = alumni
    void _omit
    await expect(
      verifyAccessToken(await token(rest), { keys, issuer: ISSUER })
    ).resolves.toEqual({ valid: false, reason: 'invalid' })
  })
})

describe('verifyIdToken', () => {
  const options = () => ({
    keys,
    issuer: ISSUER,
    audience: '48hub',
    nonce: 'n-1',
  })
  const idToken = (claims: Record<string, unknown>, audience = '48hub') =>
    new SignJWT({
      ...alumni,
      email: 'ada@k48.io',
      specialization: 'Web',
      ...claims,
    })
      .setProtectedHeader({ alg: 'RS256' })
      .setIssuer(ISSUER)
      .setSubject('7f9c2b1e-1111-4a5b-9c3d-123456789abc')
      .setAudience(audience)
      .setIssuedAt()
      .setExpirationTime('30m')
      .sign(privateKey)

  it('reads the identity of the ID token issued for this sign-in', async () => {
    await expect(
      verifyIdToken(await idToken({ nonce: 'n-1' }), options())
    ).resolves.toEqual({
      userId: '7f9c2b1e-1111-4a5b-9c3d-123456789abc',
      matricule: 'K48-B1-12',
      name: 'Ada Ndiaye',
      email: 'ada@k48.io',
      batch: 'B1',
      specialization: 'Web',
    })
  })

  it('refuses an ID token from another sign-in', async () => {
    await expect(
      verifyIdToken(await idToken({ nonce: 'other' }), options())
    ).resolves.toBeNull()
  })

  it('refuses an ID token issued to another app', async () => {
    await expect(
      verifyIdToken(await idToken({ nonce: 'n-1' }, 'another-app'), options())
    ).resolves.toBeNull()
  })
})
