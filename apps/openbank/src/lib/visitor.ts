import { cookies } from "next/headers";
import { after } from "next/server";
import { getDb } from "@/db/client";
import { deleteExpiredSessions, ensureSession } from "@/db/seed";
import { Bank } from "./bank";
import { isSessionId, SESSION_COOKIE } from "./demo-session";

/**
 * Sessions this server already found or seeded, to skip asking the database again. An entry never goes
 * stale: a reset gives the visitor a new id, and a cookie expires no later than its session.
 */
const openSessions = new Set<string>();

/**
 * The bank as the visitor's demo session sees it, with its accounts opened on first use. Every page
 * and API route goes through here, so visitors never see each other's accounts.
 */
export async function getBank(): Promise<Bank> {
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
  return new Bank(db, sessionId);
}
