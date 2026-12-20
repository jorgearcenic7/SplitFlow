import { eq, lt } from "drizzle-orm";
import { SESSION_TTL_MS } from "@/lib/demo-session";
import type { Db } from "./client";
import { accounts, demoSessions } from "./schema";

/** The SplitFlow members of the Rome trip scenario who bank here. */
export const DEMO_PAYER_MEMBER = "mario";
export const DEMO_PAYEE_MEMBER = "jorge";

/**
 * Opens the synthetic demo accounts in a visitor's session the first time it is used, and drops
 * sessions older than a day. An existing session, and its balances, are left alone.
 */
export async function ensureSession(db: Db, sessionId: string): Promise<void> {
  await db.transaction(async (tx) => {
    const created = await tx.insert(demoSessions).values({ id: sessionId }).onConflictDoNothing().returning({ id: demoSessions.id });
    if (created.length === 0) return;

    await tx.delete(demoSessions).where(lt(demoSessions.createdAt, new Date(Date.now() - SESSION_TTL_MS)));
    await tx.insert(accounts).values([
      { id: `acc_${crypto.randomUUID()}`, sessionId, holder: "Mario (demo)", splitflowMemberId: DEMO_PAYER_MEMBER, balanceCents: 8000 },
      { id: `acc_${crypto.randomUUID()}`, sessionId, holder: "Jorge (demo)", splitflowMemberId: DEMO_PAYEE_MEMBER, balanceCents: 25000 },
    ]);
  });
}

/** Deletes a visitor's session and everything in it. */
export async function deleteSession(db: Db, sessionId: string): Promise<void> {
  await db.delete(demoSessions).where(eq(demoSessions.id, sessionId));
}
