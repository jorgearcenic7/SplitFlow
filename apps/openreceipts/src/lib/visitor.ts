import { cookies } from "next/headers";
import { getDb, type Db } from "@/db/client";
import { isSessionId, SESSION_COOKIE } from "./demo-session";

/** The database and the visitor's demo session. Every page and API route that touches matches goes through here. */
export async function visitorDemo(): Promise<{ db: Db; sessionId: string }> {
  const sessionId = (await cookies()).get(SESSION_COOKIE)?.value;
  if (!isSessionId(sessionId)) {
    throw new Error("No demo session: src/proxy.ts must run for this route.");
  }
  return { db: await getDb(), sessionId };
}
