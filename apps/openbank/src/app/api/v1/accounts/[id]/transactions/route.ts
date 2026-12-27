import { apiError } from "@/lib/http";
import { getBank } from "@/lib/visitor";

/** Card payments of one of the visitor's demo accounts, newest first. Read by the bank page and the bridge. */
export async function GET(_request: Request, { params }: RouteContext<"/api/v1/accounts/[id]/transactions">) {
  const { id } = await params;
  const bank = await getBank();
  if (!(await bank.getAccount(id))) {
    return apiError("NOT_FOUND", "Unknown account.");
  }
  return Response.json({
    account_id: id,
    transactions: (await bank.listCardTransactions(id)).map((t) => ({
      id: t.id,
      description: t.description,
      amount_cents: t.amountCents,
      currency: t.currency,
      booked_at: t.bookedAt.toISOString(),
    })),
    synthetic: true,
  });
}
