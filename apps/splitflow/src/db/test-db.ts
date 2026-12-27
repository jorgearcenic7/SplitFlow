import { createLocalDb, type Db } from "./client";

// Starting PGlite takes about a second, so all tests share one database (vitest.config.ts runs them in one worker).
let shared: Promise<Db> | undefined;

/** The tests' in-memory database, with migrations applied and every visitor's data removed. */
export async function emptyTestDb(): Promise<Db> {
  shared ??= createLocalDb();
  const db = await shared;
  await db.execute("TRUNCATE splitflow.demo_sessions CASCADE");
  return db;
}
