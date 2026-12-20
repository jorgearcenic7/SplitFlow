import { getDb } from "@/db/client";
import { findCardTransaction } from "@/lib/bank";
import { apiError, hasS2sToken } from "@/lib/http";

const TRANSACTION_ID = /^tx_[0-9a-f-]{36}$/;

/** One card payment, for SplitFlow's backend to import it as an expense (S2S, shared secret). Never called from a browser. */
export async function GET(request: Request, { params }: RouteContext<"/api/v1/internal/transactions/[id]">) {
  if (!hasS2sToken(request)) {
    return apiError("UNAUTHORIZED", "Server-to-server credentials required.");
  }
  const { id } = await params;
  const transaction = TRANSACTION_ID.test(id) ? await findCardTransaction(await getDb(), id) : null;
  if (!transaction) {
    return apiError("NOT_FOUND", "Unknown transaction.");
  }
  return Response.json(
    {
      transaction: {
        id: transaction.id,
        member_id: transaction.memberId,
        description: transaction.description,
        amount_cents: transaction.amountCents,
        currency: transaction.currency,
        booked_at: transaction.bookedAt.toISOString(),
      },
    },
    { headers: { "Cache-Control": "no-store" } },
  );
}
