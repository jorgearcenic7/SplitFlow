export type ApiErrorCode = "INVALID_REQUEST" | "FORBIDDEN" | "RECEIPT_NOT_FOUND" | "PAYMENT_NOT_FOUND" | "NO_MATCH" | "UNAVAILABLE";

const STATUS: Record<ApiErrorCode, number> = {
  INVALID_REQUEST: 400,
  FORBIDDEN: 403,
  RECEIPT_NOT_FOUND: 404,
  PAYMENT_NOT_FOUND: 404,
  NO_MATCH: 422,
  UNAVAILABLE: 503,
};

/** The API's single error shape: { error: { code, message, request_id } }. */
export function apiError(code: ApiErrorCode, message: string, headers?: HeadersInit): Response {
  return Response.json({ error: { code, message, request_id: crypto.randomUUID() } }, { status: STATUS[code], headers });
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
