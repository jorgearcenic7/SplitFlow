// OpenBank's API as the agent actions use it. Runs on OpenBank's origin only: in the page,
// in the bridge's hidden frame and in the transfer window.

const API = new URL("../api/v1/", import.meta.url);

/** Synthetic demo scenario whose payer the bridge reads. */
export const DEMO_SCENARIO = "rome";

const money = new Intl.NumberFormat("en-IE", { style: "currency", currency: "EUR" });

/** Formats integer cents for people, such as "€80.00". */
export function formatCents(cents) {
  return money.format(cents / 100);
}

/** The demo payer's balance snapshot. Throws when the bank cannot be read. */
export async function getDemoBalance() {
  const response = await fetch(new URL(`demo/snapshots/${DEMO_SCENARIO}`, API));
  if (!response.ok) {
    throw new Error(`OpenBank answered ${response.status}.`);
  }
  const snapshot = await response.json();
  return {
    holder: snapshot.holder,
    balance: formatCents(snapshot.balance_cents),
    balanceCents: snapshot.balance_cents,
    snapshotId: snapshot.snapshot_id,
    expiresAt: snapshot.expires_at,
    synthetic: true,
  };
}

/**
 * A SplitFlow payment intent as OpenBank would pay it now. OpenBank's server verifies it with
 * SplitFlow and checks the balance and reserve. Returns {ok: true, payment} or {ok: false, reason}.
 */
export async function getPaymentIntent(intentId) {
  const response = await fetch(new URL(`payment-intents/${encodeURIComponent(intentId)}`, API));
  const body = await response.json().catch(() => null);
  if (!response.ok) {
    return { ok: false, reason: body?.error?.message ?? `OpenBank answered ${response.status}.` };
  }
  return {
    ok: true,
    payment: {
      intentId: body.intent.id,
      amountCents: body.intent.amount_cents,
      reserveCents: body.intent.reserve_cents,
      fromHolder: body.from.holder,
      balanceCents: body.from.balance_cents,
      toHolder: body.to.holder,
      balanceAfterCents: body.balance_after_cents,
    },
  };
}

/**
 * Pays a SplitFlow payment intent. OpenBank's server verifies it with SplitFlow again first.
 * Returns {ok: true, transfer} or {ok: false, reason}. Throws when the outcome is unknown.
 */
export async function createTransfer(intentId, idempotencyKey) {
  const response = await fetch(new URL("transfers", API), {
    method: "POST",
    headers: { "Content-Type": "application/json", "Idempotency-Key": idempotencyKey },
    body: JSON.stringify({ intent_id: intentId }),
  });
  const body = await response.json().catch(() => null);
  if (response.ok && body?.transfer) {
    return { ok: true, transfer: body.transfer };
  }
  if (response.status >= 400 && response.status < 500 && body?.error) {
    return { ok: false, reason: body.error.message };
  }
  throw new Error(`OpenBank answered ${response.status}; the transfer may or may not have been made.`);
}

/** The balance read, shared by the page's actions and the bridge. */
export function balanceAction() {
  return {
    name: "get_demo_balance",
    description: "Read the synthetic demo account's current balance at OpenBank, with a snapshot id. Changes nothing. Call it before answering about the balance. A snapshot never authorizes a payment: the bank checks the balance again when the visitor confirms.",
    effect: "read",
    inputSchema: { type: "object", properties: {}, additionalProperties: false },
    execute: getDemoBalance,
  };
}
