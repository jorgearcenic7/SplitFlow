import { cookies } from "next/headers";
import { getDb, type Db } from "@/db/client";
import { ensureSession } from "@/db/seed";
import { isSessionId, SESSION_COOKIE } from "./demo-session";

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
  await ensureSession(db, sessionId);
  return { db, sessionId };
}
