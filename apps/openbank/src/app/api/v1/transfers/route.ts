import { getBank } from "@/lib/visitor";
import { apiError, isSameOrigin } from "@/lib/http";
import { verifyIntent } from "@/lib/splitflow";

const IDEMPOTENCY_KEY_MAX_LENGTH = 100;

/**
 * Pays a SplitFlow payment intent. Only Tessel Bank's own pages call it, after the visitor confirms, so
 * it accepts same-origin requests only and requires an Idempotency-Key header. The amount, reserve and
 * people come from SplitFlow's backend, verified here, never from the request body.
 */
export async function POST(request: Request) {
  if (!isSameOrigin(request)) {
    return apiError("FORBIDDEN", "Transfers are confirmed on Tessel Bank only.");
  }
  const key = request.headers.get("idempotency-key")?.trim() ?? "";
  if (key.length === 0 || key.length > IDEMPOTENCY_KEY_MAX_LENGTH) {
    return apiError("INVALID_REQUEST", "An Idempotency-Key header is required.");
  }
  const body: unknown = await request.json().catch(() => null);
  const intentId = (body as { intent_id?: unknown } | null)?.intent_id;
  if (typeof intentId !== "string") {
    return apiError("INVALID_REQUEST", "Expected intent_id.");
  }

  const lookup = await verifyIntent(intentId);
  if (!lookup.ok) {
    return apiError(lookup.code, lookup.message);
  }
  const result = await (await getBank()).transfer(lookup.intent, key);
  if (!result.ok) {
    return apiError(result.code, result.message);
  }
  const { transfer, replayed } = result;
  return Response.json(
    {
      transfer: {
        id: transfer.id,
        from_account_id: transfer.fromAccountId,
        to_account_id: transfer.toAccountId,
        amount_cents: transfer.amountCents,
        reserve_cents: transfer.reserveCents,
        intent_id: transfer.intentId,
        created_at: transfer.createdAt.toISOString(),
      },
      replayed,
    },
    { status: replayed ? 200 : 201 },
  );
}
