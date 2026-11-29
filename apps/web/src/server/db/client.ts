import { drizzle } from "drizzle-orm/node-postgres";
import pg from "pg";
import * as schema from "./schema";

const globalDb = globalThis as typeof globalThis & { mealhrsPool?: pg.Pool };

export function hasDatabase(): boolean { return Boolean(process.env.DATABASE_URL); }

export function getPool(): pg.Pool {
  const connectionString = process.env.DATABASE_URL;
  if (!connectionString) throw new Error("DATABASE_URL is required for persistent MealHrs operations.");
  if (!globalDb.mealhrsPool) {
    globalDb.mealhrsPool = new pg.Pool({
      connectionString,
      max: process.env.NODE_ENV === "production" ? 5 : 2,
      idleTimeoutMillis: 10_000,
      connectionTimeoutMillis: 10_000,
      ssl: connectionString.includes("localhost") ? undefined : { rejectUnauthorized: false },
    });
  }
  return globalDb.mealhrsPool;
}

export function getDb() { return drizzle(getPool(), { schema }); }

/** Close and clear the cached pool for one-off CLI operations such as seeding. */
export async function closePool(): Promise<void> {
  const pool = globalDb.mealhrsPool;
  delete globalDb.mealhrsPool;
  await pool?.end();
}
