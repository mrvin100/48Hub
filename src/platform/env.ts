import 'server-only'
import { z } from 'zod'

const serverEnvSchema = z.object({
  NODE_ENV: z
    .enum(['development', 'test', 'production'])
    .default('development'),
  DATABASE_URL: z.url({
    error: issue =>
      issue.input === undefined
        ? 'DATABASE_URL is not set'
        : 'DATABASE_URL must be a postgres connection URL',
  }),
  NEXT_PUBLIC_SITE_URL: z.url().default('http://localhost:3000'),
})

export type ServerEnv = z.infer<typeof serverEnvSchema>

/**
 * Reads and validates the server environment.
 *
 * Throws one error that lists every missing or invalid variable, so a bad
 * deployment fails at the first request that needs the environment, with a
 * readable message, instead of failing later deep inside a query.
 */
export function parseServerEnv(
  source: Record<string, string | undefined>
): ServerEnv {
  const result = serverEnvSchema.safeParse(source)
  if (!result.success) {
    const problems = result.error.issues
      .map(issue => `- ${issue.path.join('.')}: ${issue.message}`)
      .join('\n')
    throw new Error(`Invalid server environment:\n${problems}`)
  }
  return result.data
}

let cached: ServerEnv | undefined

/** The validated server environment, read once per server instance. */
export function serverEnv(): ServerEnv {
  cached ??= parseServerEnv(process.env)
  return cached
}
