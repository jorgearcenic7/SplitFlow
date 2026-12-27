import { and, desc, eq, lt } from "drizzle-orm";
import type { Db } from "@/db/client";
import { matches } from "@/db/schema";
import { SESSION_TTL_MS } from "./demo-session";
import { lookupCardPayment, type CardPaymentLookup } from "./openbank";
import { findReceipt, matchConfidence, type Confidence } from "./receipts";

export interface Match {
  id: string;
  receiptId: string;
  bankTxRef: string;
  confidence: Confidence;
  createdAt: Date;
}

export type ProposeResult =
  | { ok: true; match: Match; created: boolean }
  | { ok: false; code: "RECEIPT_NOT_FOUND" | "PAYMENT_NOT_FOUND" | "NO_MATCH"; message: string };

/**
 * Saves a suggested match between a receipt and an OpenBank card payment for this visitor. The
 * payment is read from OpenBank and the confidence comes from matchConfidence, never from the caller.
 * Proposing the same pair again returns it. Throws when OpenBank cannot be reached.
 */
export async function proposeMatch(
  db: Db,
  sessionId: string,
  input: { receiptId: string; bankTxRef: string },
  lookup: CardPaymentLookup = lookupCardPayment,
): Promise<ProposeResult> {
  const receipt = findReceipt(input.receiptId);
  if (!receipt) {
    return { ok: false, code: "RECEIPT_NOT_FOUND", message: `There is no receipt "${input.receiptId}".` };
  }
  const payment = await lookup(input.bankTxRef);
  if (!payment) {
    return { ok: false, code: "PAYMENT_NOT_FOUND", message: `OpenBank has no card payment "${input.bankTxRef}".` };
  }
  const confidence = matchConfidence(receipt, payment);
  if (!confidence) {
    return { ok: false, code: "NO_MATCH", message: "The card payment's amount is not this receipt's total." };
  }

  await db.delete(matches).where(lt(matches.createdAt, new Date(Date.now() - SESSION_TTL_MS)));
  const [created] = await db
    .insert(matches)
    .values({ id: `mt_${crypto.randomUUID()}`, sessionId, receiptId: receipt.receiptId, bankTxRef: input.bankTxRef, confidence })
    .onConflictDoNothing()
    .returning();
  if (created) return { ok: true, match: created, created: true };

  const [existing] = await db
    .select()
    .from(matches)
    .where(and(eq(matches.sessionId, sessionId), eq(matches.receiptId, receipt.receiptId), eq(matches.bankTxRef, input.bankTxRef)));
  if (!existing) throw new Error("The match conflicted on insert but could not be read back.");
  return { ok: true, match: existing, created: false };
}

export async function listMatches(db: Db, sessionId: string): Promise<Match[]> {
  return db.select().from(matches).where(eq(matches.sessionId, sessionId)).orderBy(desc(matches.createdAt));
}

export function toMatchJson(m: Match) {
  return {
    id: m.id,
    receipt_id: m.receiptId,
    bank_tx_ref: m.bankTxRef,
    confidence: m.confidence,
    status: "suggested" as const,
    created_at: m.createdAt.toISOString(),
  };
}
