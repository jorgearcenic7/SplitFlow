// OpenBank's API as the agent actions use it. Runs on OpenBank's origin only: in the page,
// in the bridge's hidden frame and in the transfer window.

const API = new URL("../api/v1/", import.meta.url);

/** Synthetic demo scenario whose payer the bridge reads. */
export const DEMO_SCENARIO = "rome";

/** What a transfer action takes, both in OpenBank's page and through the bridge: only the intent id. */
export const TRANSFER_INPUT_SCHEMA = {
  type: "object",
  additionalProperties: false,
  required: ["intentId"],
  properties: {
    intentId: {
      type: "string",
      // The runtime's schema subset has no "pattern": OpenBank's server checks the format (isIntentId).
      minLength: 4,
      maxLength: 67,
      description: "SplitFlow payment intent id from the request, such as pi_6f1c2a.",
    },
  },
};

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

/**
 * The transfer for OpenBank's own page. The visitor is already on the bank, so the
 * runtime's confirmation dialog for an irreversible action is the bank's confirmation.
 */
export function pageTransferAction() {
  return {
    name: "authorize_transfer",
    description: "Pay a SplitFlow payment intent from the synthetic demo account, in one call. Take intentId exactly from the request. OpenBank reads the amount, reserve and payee from SplitFlow itself, so never pass or compute amounts. The browser asks the visitor to confirm before it runs, so never ask them to confirm in chat. Returns the transfer id, the amount and the balance after, or ok false with OpenBank's reason, such as an expired intent or the reserve.",
    effect: "irreversible",
    inputSchema: TRANSFER_INPUT_SCHEMA,
    execute: payFromPage,
  };
}

async function payFromPage(args) {
  const result = await createTransfer(args.intentId, crypto.randomUUID());
  if (!result.ok) return result;
  const { transfer } = result;
  const after = await getDemoBalance().catch(() => null);
  return {
    ok: true,
    transferId: transfer.id,
    amount: formatCents(transfer.amount_cents),
    balanceAfter: after?.balance ?? "unknown, reload the page to see it",
    intentId: transfer.intent_id,
    synthetic: true,
    note: "Paid. The visitor confirmed it on OpenBank. Reload the page to see the new balance in the accounts.",
  };
}
