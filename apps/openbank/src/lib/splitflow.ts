import type { PaymentIntent } from "./bank";

export type IntentLookup =
  | { ok: true; intent: PaymentIntent }
  | { ok: false; code: "INVALID_REQUEST" | "INTENT_NOT_FOUND" | "UNAVAILABLE"; message: string };

const INTENT_ID = /^pi_[A-Za-z0-9-]{1,64}$/;
const TIMEOUT_MS = 5000;

/** SplitFlow's base URL, for server-to-server calls. */
export function splitflowOrigin(): string {
  const url = process.env.SPLITFLOW_ORIGIN;
  if (url) return url;
  if (process.env.VERCEL) {
    throw new Error("SPLITFLOW_ORIGIN is required on Vercel.");
  }
  return "http://localhost:3000";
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

export function isIntentId(value: unknown): value is string {
  return typeof value === "string" && INTENT_ID.test(value);
}

/**
 * Asks SplitFlow's backend for a payment intent. The amount, reserve and people come only from
 * here: never from the browser, the partner's request or a model.
 */
export async function verifyIntent(id: string): Promise<IntentLookup> {
  if (!isIntentId(id)) {
    return { ok: false, code: "INVALID_REQUEST", message: "Unknown payment intent id." };
  }
  let response: Response;
  try {
    response = await fetch(new URL(`/api/v1/internal/intents/${id}`, splitflowOrigin()), {
      headers: { authorization: `Bearer ${s2sSecret()}` },
      cache: "no-store",
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });
  } catch {
    return { ok: false, code: "UNAVAILABLE", message: "SplitFlow could not be reached to verify the payment." };
  }
  if (response.status === 404) {
    return { ok: false, code: "INTENT_NOT_FOUND", message: "SplitFlow has no such payment intent." };
  }
  const intent = response.ok ? parseIntent(await response.json().catch(() => null), id) : null;
  if (!intent) {
    return { ok: false, code: "UNAVAILABLE", message: "SplitFlow could not verify the payment." };
  }
  return { ok: true, intent };
}

function parseIntent(body: unknown, id: string): PaymentIntent | null {
  const intent = (body as { intent?: Record<string, unknown> } | null)?.intent;
  if (!intent || intent.id !== id) return null;
  const { payer_id, payee_id, amount_cents, reserve_cents, currency, expires_at, outdated } = intent;
  const expiresAt = new Date(typeof expires_at === "string" ? expires_at : NaN);
  if (
    typeof payer_id !== "string" ||
    typeof payee_id !== "string" ||
    !Number.isSafeInteger(amount_cents) ||
    !Number.isSafeInteger(reserve_cents) ||
    typeof currency !== "string" ||
    Number.isNaN(expiresAt.getTime())
  ) {
    return null;
  }
  return {
    id,
    payerMemberId: payer_id,
    payeeMemberId: payee_id,
    amountCents: amount_cents as number,
    reserveCents: reserve_cents as number,
    currency,
    expiresAt,
    outdated: outdated === true, // Missing only while SplitFlow runs an older deployment.
  };
}
