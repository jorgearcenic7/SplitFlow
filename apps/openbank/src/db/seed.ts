import { eq, lt } from "drizzle-orm";
import { SESSION_TTL_MS } from "@/lib/demo-session";
import type { Db } from "./client";
import { accounts, cardTransactions, demoSessions } from "./schema";

/** The SplitFlow members of the Rome trip scenario who bank here. */
export const DEMO_PAYER_MEMBER = "mario";
export const DEMO_PAYEE_MEMBER = "jorge";

/** Synthetic card payments Mario made for the group in Rome, ready to import into SplitFlow. */
const DEMO_CARD_PAYMENTS = [
  { description: "Taxi, Fiumicino airport to hotel", amountCents: 5400, bookedAt: "2026-12-04T10:20:00Z" },
  { description: "Supermarket, water and snacks", amountCents: 1800, bookedAt: "2026-12-05T18:45:00Z" },
];

/**
 * Opens the synthetic demo accounts in a visitor's session the first time it is used, and leaves an
 * existing session and its balances alone. Returns whether it created the session.
 */
export async function ensureSession(db: Db, sessionId: string): Promise<boolean> {
  // Almost every request finds its session, so check with one query before opening a transaction.
  const [existing] = await db.select({ id: demoSessions.id }).from(demoSessions).where(eq(demoSessions.id, sessionId));
  if (existing) return false;

  return db.transaction(async (tx) => {
    const created = await tx.insert(demoSessions).values({ id: sessionId }).onConflictDoNothing().returning({ id: demoSessions.id });
    if (created.length === 0) return false;

    const payerAccountId = `acc_${crypto.randomUUID()}`;
    await tx.insert(accounts).values([
      { id: payerAccountId, sessionId, holder: "Mario (demo)", splitflowMemberId: DEMO_PAYER_MEMBER, balanceCents: 8000 },
      { id: `acc_${crypto.randomUUID()}`, sessionId, holder: "Jorge (demo)", splitflowMemberId: DEMO_PAYEE_MEMBER, balanceCents: 25000 },
      { id: `acc_${crypto.randomUUID()}`, sessionId, holder: "Gonzalo (demo)", splitflowMemberId: "gonzalo", balanceCents: 14000 },
    ]);
    await tx.insert(cardTransactions).values(
      DEMO_CARD_PAYMENTS.map((p) => ({ ...p, id: `tx_${crypto.randomUUID()}`, accountId: payerAccountId, bookedAt: new Date(p.bookedAt) })),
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
