import 'server-only'
import { z } from 'zod'

/** Treats an empty variable, as left by a copied .env template, as unset. */
const optional = <T extends z.ZodType>(schema: T) =>
  z.preprocess(value => (value === '' ? undefined : value), schema.optional())

const identityEnvSchema = z.object({
  /** Base URL of 48ID, without the API prefix, such as https://id.k48.io */
  FORTYEIGHT_ID_URL: z.url().default('http://localhost:8080'),
  /** API prefix of 48ID, /api/v1 by default. */
  FORTYEIGHT_ID_API_PREFIX: z.string().startsWith('/').default('/api/v1'),
  /** Expected issuer of 48ID tokens. Defaults to FORTYEIGHT_ID_URL. */
  FORTYEIGHT_ID_ISSUER: optional(z.url()),
  /** 48ID API key of 48hub, used for server-side identity lookups. */
  FORTYEIGHT_ID_API_KEY: optional(z.string().min(1)),
  /** Public URL of the 48ID portal, where alumni change their password. */
  FORTYEIGHT_ID_PORTAL_URL: optional(z.url()),
  /** Secret that the scheduler sends to the identity sync route. */
  CRON_SECRET: optional(z.string().min(16)),
  NODE_ENV: z
    .enum(['development', 'test', 'production'])
    .default('development'),
})

export interface IdentityConfig {
  apiUrl: string
  jwksUrl: string
  issuer: string
  apiKey?: string
  portalUrl?: string
  cronSecret?: string
  secureCookies: boolean
}

export function parseIdentityConfig(
  source: Record<string, string | undefined>
): IdentityConfig {
  const result = identityEnvSchema.safeParse(source)
  if (!result.success) {
    const problems = result.error.issues
      .map(issue => `- ${issue.path.join('.')}: ${issue.message}`)
      .join('\n')
    throw new Error(`Invalid 48ID settings:\n${problems}`)
  }
  const env = result.data
  const base = env.FORTYEIGHT_ID_URL.replace(/\/+$/, '')
  return {
    apiUrl: `${base}${env.FORTYEIGHT_ID_API_PREFIX.replace(/\/+$/, '')}`,
    jwksUrl: `${base}/.well-known/jwks.json`,
    issuer: env.FORTYEIGHT_ID_ISSUER ?? base,
    apiKey: env.FORTYEIGHT_ID_API_KEY,
    portalUrl: env.FORTYEIGHT_ID_PORTAL_URL,
    cronSecret: env.CRON_SECRET,
    secureCookies: env.NODE_ENV === 'production',
  }
}

let cached: IdentityConfig | undefined

export function identityConfig(): IdentityConfig {
  cached ??= parseIdentityConfig(process.env)
  return cached
}
