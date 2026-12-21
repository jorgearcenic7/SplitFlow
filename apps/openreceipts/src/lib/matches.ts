import { and, desc, eq, lt } from "drizzle-orm";
import type { Cents } from "@splitflow/domain";
import type { Db } from "@/db/client";
import { matches } from "@/db/schema";
import { SESSION_TTL_MS } from "./demo-session";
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
  | { ok: false; code: "RECEIPT_NOT_FOUND" | "NO_MATCH"; message: string };

/**
 * Saves a suggested match between a receipt and a bank movement for this visitor. The confidence
 * comes from matchConfidence, never from the caller. Proposing the same pair again returns it.
 */
export async function proposeMatch(
  db: Db,
  sessionId: string,
  input: { receiptId: string; bankTxRef: string; amountCents: Cents },
): Promise<ProposeResult> {
  const receipt = findReceipt(input.receiptId);
  if (!receipt) {
    return { ok: false, code: "RECEIPT_NOT_FOUND", message: `There is no receipt "${input.receiptId}".` };
  }
  const confidence = matchConfidence(receipt, input);
  if (!confidence) {
    return { ok: false, code: "NO_MATCH", message: "Neither the bank reference nor the amount matches this receipt." };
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
