import { DEMO_PAYER_MEMBER } from "@/db/seed";
import { apiError } from "@/lib/http";
import { answerPayable } from "@/lib/payable";
import { getBank } from "@/lib/visitor";

/** Whole cents as digits, up to the same limit as the bridge action. */
function readCents(value: string | null): number | null {
  const cents = value !== null && /^\d{1,8}$/.test(value) ? Number(value) : null;
  return cents !== null && cents <= 10_000_000 ? cents : null;
}

/**
 * How much of an amount the demo payer can pay now and still keep the reserve. This is what partners
 * get through the bridge instead of the balance. It never authorizes a payment.
 */
export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const amountCents = readCents(searchParams.get("amount_cents"));
  const reserveCents = readCents(searchParams.get("reserve_cents"));
  if (amountCents === null || reserveCents === null) {
    return apiError("INVALID_REQUEST", "Expected amount_cents and reserve_cents in integer cents.");
  }
  const account = await (await getBank()).getMemberAccount(DEMO_PAYER_MEMBER);
  if (!account) {
    return apiError("NOT_FOUND", "Unknown demo account.");
  }
  return Response.json(
    { payable_cents: answerPayable(account.balanceCents, amountCents, reserveCents), reserve_cents: reserveCents, currency: "EUR", synthetic: true },
    { headers: { "Cache-Control": "no-store" } },
  );
}
