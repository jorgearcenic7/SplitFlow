import { cookies } from "next/headers";
import { getDb } from "@/db/client";
import { ensureSession } from "@/db/seed";
import { Bank } from "./bank";
import { isSessionId, SESSION_COOKIE } from "./demo-session";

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
  await ensureSession(db, sessionId);
  return new Bank(db, sessionId);
}
