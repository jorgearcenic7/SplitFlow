import { cookies } from "next/headers";
import { after } from "next/server";
import { getDb, type Db } from "@/db/client";
import { deleteExpiredSessions, ensureSession } from "@/db/seed";
import { isSessionId, SESSION_COOKIE } from "./demo-session";

/**
 * Sessions this server already found or seeded, to skip asking the database again. An entry never goes
 * stale: a reset gives the visitor a new id, and a cookie expires no later than its session.
 */
const openSessions = new Set<string>();

/**
 * The database and the visitor's demo session, seeded on first use. Every page and API route
 * that shows or changes demo data goes through here, so visitors never see each other's data.
 */
export async function visitorDemo(): Promise<{ db: Db; sessionId: string }> {
  const sessionId = (await cookies()).get(SESSION_COOKIE)?.value;
  if (!isSessionId(sessionId)) {
    throw new Error("No demo session: src/proxy.ts must run for this route.");
  }
  const db = await getDb();
  if (!openSessions.has(sessionId)) {
    // A new visitor pays for the cleanup, but does not wait for it.
    if (await ensureSession(db, sessionId)) after(() => deleteExpiredSessions(db));
    openSessions.add(sessionId);
  }
  return { db, sessionId };
}
