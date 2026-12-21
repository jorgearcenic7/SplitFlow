import { apiError } from "@/lib/http";
import { findReceipt, toReceiptJson } from "@/lib/receipts";

// Synthetic demo receipts are public, so any site may read them; they hold no visitor data.
const PUBLIC = { "Access-Control-Allow-Origin": "*" };

/** A synthetic demo receipt with its lines, in integer cents. Changes nothing. */
export async function GET(_request: Request, { params }: RouteContext<"/api/v1/demo/receipts/[id]">) {
  const { id } = await params;
  const receipt = findReceipt(id);
  if (!receipt) {
    return apiError("RECEIPT_NOT_FOUND", `There is no receipt "${id}".`, PUBLIC);
  }
  return Response.json({ receipt: toReceiptJson(receipt) }, { headers: PUBLIC });
}
