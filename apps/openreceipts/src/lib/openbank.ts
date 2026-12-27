import type { CardPayment } from "./receipts";

export type CardPaymentLookup = (id: string) => Promise<CardPayment | null>;

const TIMEOUT_MS = 5000;

function setting(name: "OPENBANK_ORIGIN" | "S2S_SECRET", local: string): string {
  const value = process.env[name];
  if (value) return value;
  if (process.env.VERCEL) throw new Error(`${name} is required on Vercel.`);
  return local;
}

/**
 * Reads one card payment from OpenBank's backend (S2S, shared secret), so a match is checked against
 * the real movement and never against what a browser or a model says. Null when OpenBank has none.
 */
export const lookupCardPayment: CardPaymentLookup = async (id) => {
  const url = new URL(`/api/v1/internal/transactions/${encodeURIComponent(id)}`, setting("OPENBANK_ORIGIN", "http://127.0.0.1:3001"));
  const response = await fetch(url, {
    headers: { Authorization: `Bearer ${setting("S2S_SECRET", "local-dev-s2s-secret")}` },
    cache: "no-store",
    signal: AbortSignal.timeout(TIMEOUT_MS),
  });
  if (response.status === 404) return null;
  if (!response.ok) throw new Error(`OpenBank answered ${response.status}.`);
  const { transaction } = (await response.json()) as { transaction: { id: string; amount_cents: number; booked_at: string } };
  return { id: transaction.id, amountCents: transaction.amount_cents, bookedAt: new Date(transaction.booked_at) };
};
