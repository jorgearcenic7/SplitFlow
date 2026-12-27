import { addExpense } from "@/lib/group-repository";
import { readExpense } from "@/lib/expense-body";
import { apiError, isSameOrigin } from "@/lib/http";
import { visitorDemo } from "@/lib/visitor";

/** Adds an expense to a group. The page calls it; the shares must add up to the amount. */
export async function POST(request: Request, { params }: RouteContext<"/api/v1/groups/[id]/expenses">) {
  if (!isSameOrigin(request)) {
    return apiError("FORBIDDEN", "Expenses are added on SplitFlow only.");
  }
  const expense = await readExpense(request);
  if (!expense) {
    return apiError("INVALID_REQUEST", "Expected description, date, payer_id, amount_cents and shares.");
  }
  const { id } = await params;
  const { db, sessionId } = await visitorDemo();
  const result = await addExpense(db, sessionId, id, expense);
  return result.ok ? Response.json({ group: result.group }, { status: 201 }) : apiError(result.code, result.message);
}
