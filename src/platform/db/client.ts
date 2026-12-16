import 'server-only'
import { Pool } from '@neondatabase/serverless'
import { drizzle, type NeonDatabase } from 'drizzle-orm/neon-serverless'
import { serverEnv } from '../env'

let database: NeonDatabase | undefined

/**
 * The Drizzle client for the 48hub Neon database.
 *
 * It is created on first use, not at import time, so `next build` and pages
 * that never touch the database do not need DATABASE_URL. The pool driver
 * supports transactions, which the modules need to write their data and the
 * events that follow from it together.
 */
export function db(): NeonDatabase {
  database ??= drizzle({
    client: new Pool({ connectionString: serverEnv().DATABASE_URL }),
    casing: 'snake_case',
  })
  return database
}
