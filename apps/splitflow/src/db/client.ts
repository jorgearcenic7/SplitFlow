import { mkdirSync } from "node:fs";
import { join } from "node:path";
import { PGlite } from "@electric-sql/pglite";
import { Pool } from "@neondatabase/serverless";
import type { PgDatabase, PgQueryResultHKT } from "drizzle-orm/pg-core";
import { drizzle as drizzleNeon } from "drizzle-orm/neon-serverless";
import { drizzle as drizzlePglite } from "drizzle-orm/pglite";
import { migrate } from "drizzle-orm/pglite/migrator";
import * as schema from "./schema";
import { seed } from "./seed";

export type Db = PgDatabase<PgQueryResultHKT, typeof schema>;

const LOCAL_DATA_DIR = ".data/pglite";

// Kept on globalThis so Next.js hot reload in development reuses one connection.
const holder = globalThis as typeof globalThis & { splitflowDb?: Promise<Db> };

/**
 * Neon Postgres when DATABASE_URL is set (Vercel), otherwise an embedded PGlite database in
 * .data/ on your machine. A Vercel deployment refuses to start without DATABASE_URL.
 */
export function getDb(): Promise<Db> {
  holder.splitflowDb ??= connect().catch((error: unknown) => {
    holder.splitflowDb = undefined;
    throw error;
  });
  return holder.splitflowDb;
}

async function connect(): Promise<Db> {
  const url = process.env.DATABASE_URL;
  if (url) {
    const db = drizzleNeon({ client: new Pool({ connectionString: url }), schema, casing: "snake_case" }) as unknown as Db;
    await seed(db);
    return db;
  }
  if (process.env.VERCEL) {
    throw new Error("DATABASE_URL is required on Vercel.");
  }
  return createLocalDb(LOCAL_DATA_DIR);
}

/** An embedded database with migrations and seed applied. No dataDir means in memory (tests). */
export async function createLocalDb(dataDir?: string): Promise<Db> {
  if (dataDir) mkdirSync(dataDir, { recursive: true });
  const db = drizzlePglite({ client: new PGlite(dataDir), schema, casing: "snake_case" });
  await migrate(db, { migrationsFolder: join(process.cwd(), "drizzle"), migrationsSchema: "splitflow_migrations", migrationsTable: "__drizzle_migrations" });
  await seed(db as unknown as Db);
  return db as unknown as Db;
}
