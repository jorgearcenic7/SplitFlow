import { createHash, timingSafeEqual } from "node:crypto";
import { z } from "zod";

export type ApiErrorCode = "INVALID_REQUEST" | "UNAUTHORIZED" | "FORBIDDEN" | "NOT_FOUND" | "DUPLICATE" | "RULE_BROKEN" | "UNAVAILABLE";

const STATUS: Record<ApiErrorCode, number> = {
  INVALID_REQUEST: 400,
  UNAUTHORIZED: 401,
  FORBIDDEN: 403,
  NOT_FOUND: 404,
  DUPLICATE: 409,
  RULE_BROKEN: 422,
  UNAVAILABLE: 503,
};

/** An amount in a request. The limit is far above any real expense, and low enough that totals stay exact integers. */
export const centsField = z.int().min(0).max(10_000_000);

/** The API's single error shape: { error: { code, message, request_id } }. */
export function apiError(code: ApiErrorCode, message: string): Response {
  return Response.json({ error: { code, message, request_id: crypto.randomUUID() } }, { status: STATUS[code] });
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

/** Shared secret for server-to-server calls. Off Vercel it falls back to a fixed local value. */
export function s2sSecret(): string {
  const secret = process.env.S2S_SECRET;
  if (secret) return secret;
  if (process.env.VERCEL) {
    throw new Error("S2S_SECRET is required on Vercel.");
  }
  return "local-dev-s2s-secret";
}

/** Constant-time check of the request's bearer token against the shared S2S secret. */
export function hasS2sToken(request: Request): boolean {
  const digest = (value: string) => createHash("sha256").update(value).digest();
  return timingSafeEqual(digest(request.headers.get("authorization") ?? ""), digest(`Bearer ${s2sSecret()}`));
}
