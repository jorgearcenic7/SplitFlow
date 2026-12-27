import { and, eq, sql } from "drizzle-orm";
import type { Db } from "@/db/client";
import { groups, paymentIntents, settlements } from "@/db/schema";
import { getGroup } from "./group-repository";
import type { Group } from "./groups";
import { lookupTransfer, type TransferLookup } from "./openbank";

export type ReconcileResult =
  | { status: "paid"; group: Group }
  | { status: "unpaid" }
  | { status: "not_found" }
  | { status: "unknown"; message: string };

/**
 * Asks Tessel Bank (S2S) whether a payment intent of this visitor was paid, and only then records the
 * payment against the debt, once per intent. The amount comes from the intent and must match the bank's.
 */
export async function reconcileIntent(
  db: Db,
  sessionId: string,
  intentId: string,
  lookup: (intentId: string) => Promise<TransferLookup> = lookupTransfer,
): Promise<ReconcileResult> {
  const [found] = await db
    .select({ intent: paymentIntents, slug: groups.slug })
    .from(paymentIntents)
    .innerJoin(groups, eq(groups.id, paymentIntents.groupId))
    .where(and(eq(paymentIntents.id, intentId), eq(groups.sessionId, sessionId)));
  if (!found) {
    return { status: "not_found" };
  }
  const { intent, slug } = found;
  const paid = async (): Promise<ReconcileResult> => ({ status: "paid", group: (await getGroup(db, sessionId, slug))! });

  const [settled] = await db.select({ id: settlements.intentId }).from(settlements).where(eq(settlements.intentId, intentId));
  if (settled) {
    return paid();
  }

  const result = await lookup(intentId);
  if (!result.ok) {
    return result.code === "NOT_PAID"
      ? { status: "unpaid" }
      : { status: "unknown", message: "Tessel Bank could not be reached. Nothing was recorded; try again." };
  }
  const { transfer } = result;
  if (
    transfer.intentId !== intent.id ||
    transfer.amountCents !== intent.amountCents ||
    transfer.fromMemberId !== intent.payerId ||
    transfer.toMemberId !== intent.payeeId
  ) {
    return { status: "unknown", message: "Tessel Bank's transfer does not match this payment. Nothing was recorded." };
  }

  await db.transaction(async (tx) => {
    const inserted = await tx
      .insert(settlements)
      .values({
        intentId: intent.id,
        groupId: intent.groupId,
        fromId: intent.payerId,
        toId: intent.payeeId,
        amountCents: intent.amountCents,
        transferRef: transfer.id,
      })
      .onConflictDoNothing()
      .returning({ id: settlements.intentId });
    if (inserted.length > 0) {
      await tx.update(groups).set({ version: sql`${groups.version} + 1` }).where(eq(groups.id, intent.groupId));
    }
  });
  return paid();
}
