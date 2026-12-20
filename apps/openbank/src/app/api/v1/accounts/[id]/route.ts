import { demoBank } from "@/lib/demo-bank";
import { apiError } from "@/lib/http";

export async function GET(_request: Request, { params }: RouteContext<"/api/v1/accounts/[id]">) {
  const { id } = await params;
  const bank = demoBank();
  const account = bank.getAccount(id);
  if (!account) {
    return apiError("NOT_FOUND", "Unknown account.");
  }
  return Response.json({
    account: {
      id: account.id,
      holder: account.holder,
      balance_cents: account.balanceCents,
      currency: "EUR",
      version: account.version,
    },
    entries: bank.listEntries(id).map((entry) => ({
      id: entry.id,
      transfer_id: entry.transferId,
      amount_cents: entry.amountCents,
      created_at: entry.createdAt,
    })),
    synthetic: true,
  });
}
