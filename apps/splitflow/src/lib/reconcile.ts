import { and, desc, eq, isNull, sql } from "drizzle-orm";
import type { Db } from "@/db/client";
import { groups, paymentIntents, settlements } from "@/db/schema";
import { recordReconcile } from "./activity";
import { getGroup } from "./group-repository";
import type { Group } from "./groups";
import { lookupTransfer, type TransferLookup } from "./openbank";

export type ReconcileResult =
  | { status: "paid"; group: Group }
  | { status: "unpaid" }
  | { status: "not_found" }
  | { status: "unknown"; message: string };

/** How many unsettled intents one check asks the bank about. Older plans were checked when the newer ones were made. */
const MAX_PENDING = 10;

/**
 * Settles this visitor's payments that nobody verified, such as one made before the page was reloaded. Returns the
 * groups that changed. complete is false when the bank could not answer for every intent, so a debt may already be paid.
 */
export async function reconcilePending(
  db: Db,
  sessionId: string,
  lookup: (intentId: string) => Promise<TransferLookup> = lookupTransfer,
): Promise<{ groups: Group[]; complete: boolean }> {
  const pending = await db
    .select({ id: paymentIntents.id, slug: groups.slug })
    .from(paymentIntents)
    .innerJoin(groups, eq(groups.id, paymentIntents.groupId))
    .leftJoin(settlements, eq(settlements.intentId, paymentIntents.id))
    .where(and(eq(groups.sessionId, sessionId), isNull(settlements.intentId)))
    .orderBy(desc(paymentIntents.createdAt))
    .limit(MAX_PENDING);

  const checked = await Promise.all(
    pending.map(async ({ id, slug }) => {
      const { status } = await reconcileIntent(db, sessionId, id, lookup);
      if (status === "paid") await recordReconcile(db, sessionId, id, status);
      return { slug, status };
    }),
  );
  const paid = new Set(checked.filter((c) => c.status === "paid").map((c) => c.slug));
  const updated = await Promise.all([...paid].map((slug) => getGroup(db, sessionId, slug)));
  return { groups: updated.filter((g) => g !== null), complete: checked.every((c) => c.status !== "unknown") };
}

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
