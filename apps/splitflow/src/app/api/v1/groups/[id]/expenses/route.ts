import { z } from "zod";
import { addExpense } from "@/lib/group-repository";
import { apiError, isSameOrigin } from "@/lib/http";
import { visitorDemo } from "@/lib/visitor";

// Far above any real expense, and low enough that a group's totals stay exact integers.
const MAX_CENTS = 10_000_000;
const cents = z.int().min(0).max(MAX_CENTS);
const Body = z.object({
  description: z.string().trim().min(1).max(120),
  payer_id: z.string().min(1).max(40),
  amount_cents: cents,
  shares: z.array(z.object({ member_id: z.string().min(1).max(40), cents })).min(1).max(50),
});

/** Adds an expense to a group. The page calls it; the shares must add up to the amount. */
export async function POST(request: Request, { params }: RouteContext<"/api/v1/groups/[id]/expenses">) {
  if (!isSameOrigin(request)) {
    return apiError("FORBIDDEN", "Expenses are added on SplitFlow only.");
  }
  const body = Body.safeParse(await request.json().catch(() => null));
  if (!body.success) {
    return apiError("INVALID_REQUEST", "Expected description, payer_id, amount_cents and shares.");
  }
  const { id } = await params;
  const { description, payer_id, amount_cents, shares } = body.data;
  const { db, sessionId } = await visitorDemo();
  const result = await addExpense(db, sessionId, id, {
    description,
    payerId: payer_id,
    amountCents: amount_cents,
    shares: shares.map((s) => ({ memberId: s.member_id, cents: s.cents })),
  });
  if (!result.ok) {
    return apiError(result.code, result.message);
  }
  return Response.json({ group: result.group }, { status: 201 });
}
