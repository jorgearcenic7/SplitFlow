import type { TransferErrorCode } from "./bank";
import type { IntentLookup } from "./splitflow";

export type ApiErrorCode =
  | TransferErrorCode
  | Extract<IntentLookup, { ok: false }>["code"]
  | "FORBIDDEN"
  | "NOT_FOUND";

const STATUS: Record<ApiErrorCode, number> = {
  INVALID_REQUEST: 400,
  FORBIDDEN: 403,
  NOT_FOUND: 404,
  ACCOUNT_NOT_FOUND: 404,
  INTENT_NOT_FOUND: 404,
  IDEMPOTENCY_CONFLICT: 409,
  INTENT_ALREADY_PAID: 409,
  INSUFFICIENT_FUNDS: 422,
  RESERVE_BREACH: 422,
  INTENT_EXPIRED: 422,
  UNAVAILABLE: 503,
};

/** The API's single error shape: { error: { code, message, request_id } }. */
export function apiError(code: ApiErrorCode, message: string): Response {
  return Response.json(
    { error: { code, message, request_id: crypto.randomUUID() } },
    { status: STATUS[code] },
  );
}

/** Same-origin writes only: a browser always sends Origin on a cross-site POST. */
export function isSameOrigin(request: Request): boolean {
  const origin = request.headers.get("origin");
  if (origin === null) {
    return true;
  }
  try {
    return new URL(origin).host === request.headers.get("host");
  } catch {
    return false;
  }
}
