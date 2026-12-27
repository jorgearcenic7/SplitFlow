import { getDb } from "@/db/client";
import { recordActivity, sessionOfIntent } from "@/lib/activity";
import { apiError, hasS2sToken } from "@/lib/http";
import { getPaymentIntent } from "@/lib/intents";

/** A payment intent for Tessel Bank's backend (S2S, shared secret). Never called from a browser. */
export async function GET(request: Request, { params }: RouteContext<"/api/v1/internal/intents/[id]">) {
  if (!hasS2sToken(request)) {
    return apiError("UNAUTHORIZED", "Server-to-server credentials required.");
  }
  const { id } = await params;
  const db = await getDb();
  const intent = await getPaymentIntent(db, id);
  if (!intent) {
    return apiError("NOT_FOUND", "Unknown payment intent.");
  }
  const sessionId = await sessionOfIntent(db, id);
  if (sessionId) {
    await recordActivity(db, sessionId, {
      actor: "bank",
      step: "Tessel Bank verified the payment intent with SplitFlow (S2S)",
      outcome: "Amounts read from SplitFlow, not from the request",
      ref: id,
      dedupeKey: `verified:${id}`,
    });
  }
  return Response.json(
    {
      intent: {
        id: intent.id,
        group_id: intent.groupId,
        group_version: intent.groupVersion,
        payer_id: intent.payerId,
        payee_id: intent.payeeId,
        amount_cents: intent.amountCents,
        reserve_cents: intent.reserveCents,
        currency: intent.currency,
        created_at: intent.createdAt.toISOString(),
        expires_at: intent.expiresAt.toISOString(),
        outdated: intent.outdated,
      },
    },
    { headers: { "Cache-Control": "no-store" } },
  );
}
