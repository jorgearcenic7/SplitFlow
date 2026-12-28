import { s2sSecret } from "./http";

/** The transfer that paid an intent, as Tessel Bank reports it. */
export interface BankTransfer {
  id: string;
  intentId: string;
  amountCents: number;
  fromMemberId: string;
  toMemberId: string;
}

export type TransferLookup = { ok: true; transfer: BankTransfer } | { ok: false; code: "NOT_PAID" | "UNAVAILABLE" };

/** A card payment as Tessel Bank reports it. */
export interface BankTransaction {
  id: string;
  memberId: string;
  description: string;
  amountCents: number;
  currency: string;
  /** The day it was paid, such as "2026-12-04". */
  date: string;
}

export type TransactionLookup = { ok: true; transaction: BankTransaction } | { ok: false; code: "NOT_FOUND" | "UNAVAILABLE" };

const TIMEOUT_MS = 5000;

/** Tessel Bank's origin, for server-to-server calls. */
function openbankOrigin(): string {
  const url = process.env.OPENBANK_ORIGIN;
  if (url) return url;
  if (process.env.VERCEL) {
    throw new Error("OPENBANK_ORIGIN is required on Vercel.");
  }
  return "http://127.0.0.1:3001";
}

/** A GET to Tessel Bank's S2S API, or null when it cannot be reached. */
async function getInternal(path: string): Promise<Response | null> {
  try {
    return await fetch(new URL(`/api/v1/internal/${path}`, openbankOrigin()), {
      headers: { authorization: `Bearer ${s2sSecret()}` },
      cache: "no-store",
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });
  } catch {
    return null;
  }
}

/** Asks Tessel Bank's backend whether, and how, an intent was paid. Never trusts the browser or a model for it. */
export async function lookupTransfer(intentId: string): Promise<TransferLookup> {
  const response = await getInternal(`transfers/by-intent/${encodeURIComponent(intentId)}`);
  if (!response) {
    return { ok: false, code: "UNAVAILABLE" };
  }
  if (response.status === 404) {
    return { ok: false, code: "NOT_PAID" };
  }
  const transfer = response.ok ? parseTransfer(await response.json().catch(() => null)) : null;
  return transfer ? { ok: true, transfer } : { ok: false, code: "UNAVAILABLE" };
}

/** Asks Tessel Bank's backend for a card payment, so its payer and amount never come from the browser or a model. */
export async function lookupTransaction(transactionId: string): Promise<TransactionLookup> {
  const response = await getInternal(`transactions/${encodeURIComponent(transactionId)}`);
  if (response?.status === 404) {
    return { ok: false, code: "NOT_FOUND" };
  }
  const transaction = response?.ok ? parseTransaction(await response.json().catch(() => null)) : null;
  return transaction ? { ok: true, transaction } : { ok: false, code: "UNAVAILABLE" };
}

function parseTransaction(body: unknown): BankTransaction | null {
  const t = (body as { transaction?: Record<string, unknown> } | null)?.transaction;
  if (
    !t ||
    typeof t.id !== "string" ||
    typeof t.member_id !== "string" ||
    typeof t.description !== "string" ||
    !Number.isSafeInteger(t.amount_cents) ||
    typeof t.currency !== "string" ||
    typeof t.booked_at !== "string"
  ) {
    return null;
  }
  return { id: t.id, memberId: t.member_id, description: t.description, amountCents: t.amount_cents as number, currency: t.currency, date: t.booked_at.slice(0, 10) };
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
