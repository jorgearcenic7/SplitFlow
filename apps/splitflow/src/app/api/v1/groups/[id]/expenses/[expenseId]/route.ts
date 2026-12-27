import { readExpense } from "@/lib/expense-body";
import { deleteExpense, updateExpense } from "@/lib/group-repository";
import { apiError, isSameOrigin } from "@/lib/http";
import { visitorDemo } from "@/lib/visitor";

type Context = RouteContext<"/api/v1/groups/[id]/expenses/[expenseId]">;

/** Replaces an expense's details. Only the page calls it: the agent cannot edit expenses. */
export async function PUT(request: Request, { params }: Context) {
  if (!isSameOrigin(request)) {
    return apiError("FORBIDDEN", "Expenses are edited on SplitFlow only.");
  }
  const expense = await readExpense(request);
  if (!expense) {
    return apiError("INVALID_REQUEST", "Expected description, date, payer_id, amount_cents and shares.");
  }
  const { id, expenseId } = await params;
  const { db, sessionId } = await visitorDemo();
  const result = await updateExpense(db, sessionId, id, expenseId, expense);
  return result.ok ? Response.json({ group: result.group }) : apiError(result.code, result.message);
}

/** Deletes an expense. Only the page calls it, after asking the visitor. */
export async function DELETE(request: Request, { params }: Context) {
  if (!isSameOrigin(request)) {
    return apiError("FORBIDDEN", "Expenses are deleted on SplitFlow only.");
  }
  const { id, expenseId } = await params;
  const { db, sessionId } = await visitorDemo();
  const result = await deleteExpense(db, sessionId, id, expenseId);
  return result.ok ? Response.json({ group: result.group }) : apiError(result.code, result.message);
}
