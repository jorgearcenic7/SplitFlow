import { getDb } from "@/db/client";
import { findTransferByIntent } from "@/lib/bank";
import { apiError, hasS2sToken } from "@/lib/http";
import { isIntentId } from "@/lib/splitflow";

/** Whether a SplitFlow payment intent was paid, for SplitFlow's backend (S2S, shared secret). Never called from a browser. */
export async function GET(request: Request, { params }: RouteContext<"/api/v1/internal/transfers/by-intent/[id]">) {
  if (!hasS2sToken(request)) {
    return apiError("UNAUTHORIZED", "Server-to-server credentials required.");
  }
  const { id } = await params;
  const transfer = isIntentId(id) ? await findTransferByIntent(await getDb(), id) : null;
  if (!transfer) {
    return apiError("NOT_FOUND", "No transfer paid this intent.");
  }
  return Response.json(
    {
      transfer: {
        id: transfer.transferId,
        intent_id: transfer.intentId,
        status: "completed",
        amount_cents: transfer.amountCents,
        from_member_id: transfer.fromMemberId,
        to_member_id: transfer.toMemberId,
        created_at: transfer.createdAt.toISOString(),
      },
    },
    { headers: { "Cache-Control": "no-store" } },
  );
}
