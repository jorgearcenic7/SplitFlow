import { recordReconcile } from "@/lib/activity";
import { apiError, isSameOrigin } from "@/lib/http";
import { reconcileIntent } from "@/lib/reconcile";
import { visitorDemo } from "@/lib/visitor";

/**
 * Checks with Tessel Bank (S2S) whether the visitor's payment intent was paid and, if so, records it
 * against the debt. Answers { status: "paid", group } or { status: "unpaid" }.
 */
export async function POST(request: Request, { params }: RouteContext<"/api/v1/settlements/[intentId]/reconcile">) {
  if (!isSameOrigin(request)) {
    return apiError("FORBIDDEN", "Payments are reconciled on SplitFlow only.");
  }
  const { intentId } = await params;
  const { db, sessionId } = await visitorDemo();
  const result = await reconcileIntent(db, sessionId, intentId);
  if (result.status !== "not_found") {
    await recordReconcile(db, sessionId, intentId, result.status);
  }
  switch (result.status) {
    case "not_found":
      return apiError("NOT_FOUND", "Unknown payment intent.");
    case "unknown":
      return apiError("UNAVAILABLE", result.message);
    default:
      return Response.json(result);
  }
}
