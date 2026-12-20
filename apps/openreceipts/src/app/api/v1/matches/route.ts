import { z } from "zod";
import { apiError, isSameOrigin } from "@/lib/http";
import { proposeMatch, toMatchJson } from "@/lib/matches";
import { visitorDemo } from "@/lib/visitor";

const Body = z.object({
  receipt_id: z.string().min(1).max(64),
  bank_tx_ref: z.string().trim().min(1).max(64),
  amount_cents: z.int().min(0).max(Number.MAX_SAFE_INTEGER),
});

/** Saves a suggested receipt-to-bank-movement match. A suggestion changes no balance and settles nothing. */
export async function POST(request: Request) {
  if (!isSameOrigin(request)) {
    return apiError("FORBIDDEN", "Matches are proposed on OpenReceipts only.");
  }
  const body = Body.safeParse(await request.json().catch(() => null));
  if (!body.success) {
    return apiError("INVALID_REQUEST", "Expected receipt_id, bank_tx_ref and amount_cents.");
  }
  const { db, sessionId } = await visitorDemo();
  const result = await proposeMatch(db, sessionId, {
    receiptId: body.data.receipt_id,
    bankTxRef: body.data.bank_tx_ref,
    amountCents: body.data.amount_cents,
  });
  if (!result.ok) {
    return apiError(result.code, result.message);
  }
  return Response.json({ match: toMatchJson(result.match) }, { status: result.created ? 201 : 200 });
}
