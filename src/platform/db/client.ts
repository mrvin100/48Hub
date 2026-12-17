import 'server-only'
import { Pool as NeonPool } from '@neondatabase/serverless'
import { drizzle as drizzleNeon } from 'drizzle-orm/neon-serverless'
import { drizzle as drizzlePg } from 'drizzle-orm/node-postgres'
import type { PgDatabase, PgQueryResultHKT } from 'drizzle-orm/pg-core'
import { Pool as PgPool } from 'pg'
import { serverEnv } from '../env'
import { usesNeonDriver } from './driver'

/** The Drizzle client, whichever driver serves it. */
export type Database = PgDatabase<PgQueryResultHKT>

let database: Database | undefined

/**
 * The Drizzle client for the 48hub database.
 *
 * Neon hosts go through Neon's serverless driver, which suits Vercel
 * functions. Any other Postgres, such as the one in docker-compose.yml for
 * local work, goes through node-postgres, since Neon's driver only speaks
 * to Neon over WebSocket.
 *
 * It is created on first use, not at import time, so `next build` and pages
 * that never touch the database do not need DATABASE_URL. Both pool drivers
 * support transactions, which the modules need to write their data and the
 * events that follow from it together.
 */
export function db(): Database {
  if (!database) {
    const connectionString = serverEnv().DATABASE_URL
    database = usesNeonDriver(connectionString)
      ? drizzleNeon({
          client: new NeonPool({ connectionString }),
          casing: 'snake_case',
        })
      : drizzlePg({
          client: new PgPool({ connectionString }),
          casing: 'snake_case',
        })
  }
  return database
}
