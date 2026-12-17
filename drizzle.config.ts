import { config } from 'dotenv'
import { defineConfig } from 'drizzle-kit'

// Same order as Next.js: .env.local wins over .env.
config({ path: ['.env.local', '.env'], quiet: true })

/**
 * Each module keeps its tables in src/modules/<name>/internal/data/schema.ts,
 * and shared platform tables live in src/platform/db. Migrations are
 * generated into drizzle/ and applied with `pnpm db:migrate`.
 *
 * drizzle-kit connects with node-postgres (`pg`), which reaches both Neon
 * and a local Postgres.
 */
export default defineConfig({
  dialect: 'postgresql',
  schema: [
    './src/modules/*/internal/data/schema.ts',
    './src/platform/db/schema.ts',
  ],
  out: './drizzle',
  casing: 'snake_case',
  strict: true,
  verbose: true,
  dbCredentials: {
    url: process.env.DATABASE_URL ?? '',
  },
})
