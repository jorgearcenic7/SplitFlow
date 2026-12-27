import { getBank } from "@/lib/visitor";
import { apiError, isSameOrigin } from "@/lib/http";
import { verifyIntent } from "@/lib/splitflow";

/**
 * A SplitFlow payment intent as Tessel Bank would pay it now: verified with SplitFlow and checked
 * against the payer's balance and reserve. The confirmation window shows this. It changes nothing.
 */
export async function GET(request: Request, { params }: RouteContext<"/api/v1/payment-intents/[id]">) {
  if (!isSameOrigin(request)) {
    return apiError("FORBIDDEN", "Payment details are shown on Tessel Bank only.");
  }
  const { id } = await params;
  const lookup = await verifyIntent(id);
  if (!lookup.ok) {
    return apiError(lookup.code, lookup.message);
  }
  const { intent } = lookup;
  const quote = await (await getBank()).quote(intent);
  if (!quote.ok) {
    return apiError(quote.code, quote.message);
  }
  return Response.json({
    intent: {
      id: intent.id,
      amount_cents: intent.amountCents,
      reserve_cents: intent.reserveCents,
      currency: intent.currency,
      expires_at: intent.expiresAt.toISOString(),
    },
    from: { holder: quote.from.holder, balance_cents: quote.from.balanceCents },
    to: { holder: quote.to.holder },
    balance_after_cents: quote.balanceAfterCents,
    synthetic: true,
  });
}
