import type { Cents, MemberId } from "@splitflow/domain";
import { eq } from "drizzle-orm";
import type { Db } from "@/db/client";
import { paymentIntents } from "@/db/schema";
import { findGroup } from "./group-repository";
import { planPayment, type PlanResult } from "./settlement";

export const INTENT_TTL_MS = 5 * 60 * 1000;

export type PaymentIntent = typeof paymentIntents.$inferSelect;

/**
 * Plans the payment with payableNow and saves it as an immutable intent that expires in five
 * minutes. Moves no money: Tessel Bank pays it only after verifying it here and the visitor confirms.
 */
export async function createPaymentIntent(
  db: Db,
  sessionId: string,
  payerId: MemberId,
  input: { groupId: string; bankBalanceCents: Cents; reserveCents: Cents },
): Promise<PlanResult> {
  const found = await findGroup(db, sessionId, input.groupId);
  if (!found) {
    return { ok: false, reason: `There is no group "${input.groupId}".` };
  }
  const { rowId, group } = found;
  const quote = planPayment([group], payerId, input);
  if (!quote.ok) {
    return quote;
  }

  const intent: PaymentIntent = {
    id: `pi_${crypto.randomUUID()}`,
    groupId: rowId,
    groupVersion: group.version,
    payerId,
    payeeId: quote.payToId,
    debtCents: quote.debtCents,
    amountCents: quote.paymentCents,
    reserveCents: quote.reserveCents,
    bankBalanceCents: input.bankBalanceCents,
    currency: "EUR",
    createdAt: new Date(),
    expiresAt: new Date(Date.now() + INTENT_TTL_MS),
  };
  await db.insert(paymentIntents).values(intent);
  return {
    ...quote,
    intentId: intent.id,
    expiresAt: intent.expiresAt.toISOString(),
    bankRequest: `Pay SplitFlow payment intent ${intent.id}.`,
  };
}

export async function getPaymentIntent(db: Db, id: string): Promise<PaymentIntent | null> {
  const [intent] = await db.select().from(paymentIntents).where(eq(paymentIntents.id, id));
  return intent ?? null;
}
