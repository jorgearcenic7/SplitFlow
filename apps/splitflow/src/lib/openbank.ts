import { s2sSecret } from "./http";

/** The transfer that paid an intent, as OpenBank reports it. */
export interface BankTransfer {
  id: string;
  intentId: string;
  amountCents: number;
  fromMemberId: string;
  toMemberId: string;
}

export type TransferLookup = { ok: true; transfer: BankTransfer } | { ok: false; code: "NOT_PAID" | "UNAVAILABLE" };

const TIMEOUT_MS = 5000;

/** OpenBank's origin, for server-to-server calls. */
function openbankOrigin(): string {
  const url = process.env.OPENBANK_ORIGIN;
  if (url) return url;
  if (process.env.VERCEL) {
    throw new Error("OPENBANK_ORIGIN is required on Vercel.");
  }
  return "http://127.0.0.1:3001";
}

/** Asks OpenBank's backend whether, and how, an intent was paid. Never trusts the browser or a model for it. */
export async function lookupTransfer(intentId: string): Promise<TransferLookup> {
  let response: Response;
  try {
    response = await fetch(new URL(`/api/v1/internal/transfers/by-intent/${encodeURIComponent(intentId)}`, openbankOrigin()), {
      headers: { authorization: `Bearer ${s2sSecret()}` },
      cache: "no-store",
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });
  } catch {
    return { ok: false, code: "UNAVAILABLE" };
  }
  if (response.status === 404) {
    return { ok: false, code: "NOT_PAID" };
  }
  const transfer = response.ok ? parseTransfer(await response.json().catch(() => null)) : null;
  return transfer ? { ok: true, transfer } : { ok: false, code: "UNAVAILABLE" };
}

function parseTransfer(body: unknown): BankTransfer | null {
  const t = (body as { transfer?: Record<string, unknown> } | null)?.transfer;
  if (
    !t ||
    typeof t.id !== "string" ||
    typeof t.intent_id !== "string" ||
    !Number.isSafeInteger(t.amount_cents) ||
    typeof t.from_member_id !== "string" ||
    typeof t.to_member_id !== "string"
  ) {
    return null;
  }
  return {
    id: t.id,
    intentId: t.intent_id,
    amountCents: t.amount_cents as number,
    fromMemberId: t.from_member_id,
    toMemberId: t.to_member_id,
  };
}
