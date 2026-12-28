import { eq, lt } from "drizzle-orm";
import { DEMO_GROUPS } from "@/lib/groups";
import { SESSION_TTL_MS } from "@/lib/demo-session";
import type { Db } from "./client";
import { demoSessions, expenseShares, expenses, groupMembers, groups } from "./schema";

/**
 * Copies the synthetic demo groups into a visitor's session the first time it is used, and leaves an
 * existing session alone. Returns whether it created the session.
 */
export async function ensureSession(db: Db, sessionId: string): Promise<boolean> {
  // Almost every request finds its session, so check with one query before opening a transaction.
  const [existing] = await db.select({ id: demoSessions.id }).from(demoSessions).where(eq(demoSessions.id, sessionId));
  if (existing) return false;

  // The first visit waits for this, so each table gets one insert.
  const demoGroups = DEMO_GROUPS.map((group) => ({ ...group, rowId: `grp_${crypto.randomUUID()}` }));
  const demoExpenses = demoGroups.flatMap(({ rowId, expenses }) =>
    expenses.map((e) => ({ ...e, id: `exp_${crypto.randomUUID()}`, groupId: rowId })),
  );
  return db.transaction(async (tx) => {
    const created = await tx.insert(demoSessions).values({ id: sessionId }).onConflictDoNothing().returning({ id: demoSessions.id });
    if (created.length === 0) return false;

    await tx.insert(groups).values(demoGroups.map((g) => ({ id: g.rowId, sessionId, slug: g.id, name: g.name })));
    await tx.insert(groupMembers).values(
      demoGroups.flatMap((g) => g.members.map((m, position) => ({ groupId: g.rowId, memberId: m.id, name: m.name, position }))),
    );
    await tx.insert(expenses).values(
      demoExpenses.map(({ id, groupId, description, payerId, amountCents, date }) => ({ id, groupId, description, payerId, amountCents, createdAt: new Date(date) })),
    );
    await tx.insert(expenseShares).values(
      demoExpenses.flatMap((e) => e.shares.map((s) => ({ expenseId: e.id, memberId: s.memberId, cents: s.cents }))),
    );
    return true;
  });
}

/** Drops the sessions older than a day, whose cookies have expired too. */
export async function deleteExpiredSessions(db: Db): Promise<void> {
  await db.delete(demoSessions).where(lt(demoSessions.createdAt, new Date(Date.now() - SESSION_TTL_MS)));
}

/** Deletes a visitor's session and everything in it. */
export async function deleteSession(db: Db, sessionId: string): Promise<void> {
  await db.delete(demoSessions).where(eq(demoSessions.id, sessionId));
}
