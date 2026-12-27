import { apiError, isSameOrigin } from "@/lib/http";
import { reconcilePending } from "@/lib/reconcile";
import { visitorDemo } from "@/lib/visitor";

/** Settles the visitor's payments that nobody verified yet. Answers { groups }, only those that changed. */
export async function POST(request: Request) {
  if (!isSameOrigin(request)) {
    return apiError("FORBIDDEN", "Payments are reconciled on SplitFlow only.");
  }
  const { db, sessionId } = await visitorDemo();
  const { groups } = await reconcilePending(db, sessionId);
  return Response.json({ groups });
}
