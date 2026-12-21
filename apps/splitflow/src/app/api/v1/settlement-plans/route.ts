import { z } from "zod";
import { recordActivity } from "@/lib/activity";
import { apiError, isSameOrigin } from "@/lib/http";
import { createPaymentIntent } from "@/lib/intents";
import { visitorDemo } from "@/lib/visitor";

const MAX_CENTS = 10_000_000;
const cents = z.int().min(0).max(MAX_CENTS);
const Body = z.object({
  group_id: z.string().min(1).max(40),
  payer_id: z.string().min(1).max(40),
  bank_balance_cents: cents,
  reserve_cents: cents,
});

/**
 * Plans how much of the payer's debt to pay now with payableNow and saves it as a payment intent
 * that OpenBank verifies before paying. Moves no money.
 */
export async function POST(request: Request) {
  if (!isSameOrigin(request)) {
    return apiError("FORBIDDEN", "Plans are made on SplitFlow only.");
  }
  const body = Body.safeParse(await request.json().catch(() => null));
  if (!body.success) {
    return apiError("INVALID_REQUEST", "Expected group_id, payer_id, bank_balance_cents and reserve_cents in integer cents.");
  }
  const { group_id, payer_id, bank_balance_cents, reserve_cents } = body.data;
  const { db, sessionId } = await visitorDemo();
  const plan = await createPaymentIntent(db, sessionId, payer_id, {
    groupId: group_id,
    bankBalanceCents: bank_balance_cents,
    reserveCents: reserve_cents,
  });
  if (!plan.ok) {
    return apiError("RULE_BROKEN", plan.reason);
  }
  await recordActivity(db, sessionId, {
    actor: "code",
    step: "Calculated the payment with payableNow and saved the intent",
    outcome: plan.summary,
    ref: plan.intentId,
  });
  return Response.json({ plan }, { status: 201 });
}
