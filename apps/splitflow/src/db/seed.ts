import { eq, lt } from "drizzle-orm";
import { DEMO_GROUPS } from "@/lib/groups";
import { SESSION_TTL_MS } from "@/lib/demo-session";
import type { Db } from "./client";
import { demoSessions, expenseShares, expenses, groupMembers, groups } from "./schema";

/**
 * Copies the synthetic demo groups into a visitor's session the first time it is used, and drops
 * sessions older than a day. An existing session is left alone.
 */
export async function ensureSession(db: Db, sessionId: string): Promise<void> {
  // Almost every request finds its session, so check with one query before opening a transaction.
  const [existing] = await db.select({ id: demoSessions.id }).from(demoSessions).where(eq(demoSessions.id, sessionId));
  if (existing) return;

  await db.transaction(async (tx) => {
    const created = await tx.insert(demoSessions).values({ id: sessionId }).onConflictDoNothing().returning({ id: demoSessions.id });
    if (created.length === 0) return;

    await tx.delete(demoSessions).where(lt(demoSessions.createdAt, new Date(Date.now() - SESSION_TTL_MS)));
    for (const group of DEMO_GROUPS) {
      const groupId = `grp_${crypto.randomUUID()}`;
      await tx.insert(groups).values({ id: groupId, sessionId, slug: group.id, name: group.name });
      await tx.insert(groupMembers).values(group.members.map((m, position) => ({ groupId, memberId: m.id, name: m.name, position })));
      for (const e of group.expenses) {
        const expenseId = `exp_${crypto.randomUUID()}`;
        await tx.insert(expenses).values({ id: expenseId, groupId, description: e.description, payerId: e.payerId, amountCents: e.amountCents });
        await tx.insert(expenseShares).values(e.shares.map((s) => ({ expenseId, memberId: s.memberId, cents: s.cents })));
      }
    }
  });
}

/** Deletes a visitor's session and everything in it. */
export async function deleteSession(db: Db, sessionId: string): Promise<void> {
  await db.delete(demoSessions).where(eq(demoSessions.id, sessionId));
}
