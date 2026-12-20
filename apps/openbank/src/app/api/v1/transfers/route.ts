import type { TransferRequest } from "@/lib/bank";
import { demoBank } from "@/lib/demo-bank";
import { apiError, isSameOrigin } from "@/lib/http";

const IDEMPOTENCY_KEY_MAX_LENGTH = 100;

/**
 * Makes a transfer. Only OpenBank's own pages call it, after the visitor confirms, so it accepts
 * same-origin requests only and requires an Idempotency-Key header.
 */
export async function POST(request: Request) {
  if (!isSameOrigin(request)) {
    return apiError("FORBIDDEN", "Transfers are confirmed on OpenBank only.");
  }
  const key = request.headers.get("idempotency-key")?.trim() ?? "";
  if (key.length === 0 || key.length > IDEMPOTENCY_KEY_MAX_LENGTH) {
    return apiError("INVALID_REQUEST", "An Idempotency-Key header is required.");
  }
  const transferRequest = parseTransferRequest(await request.json().catch(() => null));
  if (!transferRequest) {
    return apiError("INVALID_REQUEST", "Expected from_account_id, to_account_id, amount_cents, reserve_cents and reference.");
  }

  const result = demoBank().transfer(transferRequest, key);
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
        reference: transfer.reference,
        created_at: transfer.createdAt,
      },
      replayed,
    },
    { status: replayed ? 200 : 201 },
  );
}

function parseTransferRequest(body: unknown): TransferRequest | null {
  if (typeof body !== "object" || body === null) {
    return null;
  }
  const { from_account_id, to_account_id, amount_cents, reserve_cents, reference } = body as Record<string, unknown>;
  if (
    typeof from_account_id !== "string" ||
    typeof to_account_id !== "string" ||
    typeof amount_cents !== "number" ||
    typeof reserve_cents !== "number" ||
    typeof reference !== "string"
  ) {
    return null;
  }
  return {
    fromAccountId: from_account_id,
    toAccountId: to_account_id,
    amountCents: amount_cents,
    reserveCents: reserve_cents,
    reference: reference.trim(),
  };
}
