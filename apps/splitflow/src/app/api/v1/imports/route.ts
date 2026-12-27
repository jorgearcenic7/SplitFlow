import { z } from "zod";
import { recordActivity } from "@/lib/activity";
import { apiError, isSameOrigin } from "@/lib/http";
import { importBankTransaction } from "@/lib/imports";
import { visitorDemo } from "@/lib/visitor";

const Body = z.object({
  group_id: z.string().min(1).max(40),
  bank_tx_id: z.string().regex(/^tx_[0-9a-f-]{36}$/),
});

/**
 * Imports a Tessel Bank card payment as an expense of a group. Takes only ids: Tessel Bank's backend gives
 * the payer and amount. Answers 201 imported, or 200 duplicate when the transaction was imported before.
 */
export async function POST(request: Request) {
  if (!isSameOrigin(request)) {
    return apiError("FORBIDDEN", "Imports are made on SplitFlow only.");
  }
  const body = Body.safeParse(await request.json().catch(() => null));
  if (!body.success) {
    return apiError("INVALID_REQUEST", "Expected group_id and a Tessel Bank bank_tx_id such as tx_….");
  }
  const { db, sessionId } = await visitorDemo();
  const result = await importBankTransaction(db, sessionId, body.data.group_id, body.data.bank_tx_id);
  if (result.status === "refused") {
    return apiError(result.code, result.message);
  }
  await recordActivity(db, sessionId, {
    actor: "code",
    step: "Read the payment from Tessel Bank (S2S) and split it equally",
    outcome: result.status === "imported" ? "Imported as an expense" : "Already imported, nothing changed",
    ref: body.data.bank_tx_id,
  });
  return Response.json(result, { status: result.status === "imported" ? 201 : 200 });
}
