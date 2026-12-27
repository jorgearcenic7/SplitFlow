import { z } from "zod";
import { apiError, isSameOrigin } from "@/lib/http";
import { proposeMatch, toMatchJson } from "@/lib/matches";
import { visitorDemo } from "@/lib/visitor";

const Body = z.object({
  receipt_id: z.string().min(1).max(64),
  bank_tx_ref: z.string().trim().min(1).max(64),
});

/** Saves a suggested match between a receipt and an OpenBank card payment. It changes no balance and settles nothing. */
export async function POST(request: Request) {
  if (!isSameOrigin(request)) {
    return apiError("FORBIDDEN", "Matches are proposed on OpenReceipts only.");
  }
  const body = Body.safeParse(await request.json().catch(() => null));
  if (!body.success) {
    return apiError("INVALID_REQUEST", "Expected receipt_id and bank_tx_ref, the OpenBank card payment id.");
  }
  const { db, sessionId } = await visitorDemo();
  const result = await proposeMatch(db, sessionId, { receiptId: body.data.receipt_id, bankTxRef: body.data.bank_tx_ref }).catch(
    () => null,
  );
  if (!result) {
    return apiError("UNAVAILABLE", "OpenBank could not be reached to check the card payment. Nothing was saved.");
  }
  if (!result.ok) {
    return apiError(result.code, result.message);
  }
  return Response.json({ match: toMatchJson(result.match) }, { status: result.created ? 201 : 200 });
}
