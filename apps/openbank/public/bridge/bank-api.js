// OpenBank's API as the agent actions use it. Runs on OpenBank's origin only: in the page,
// in the bridge's hidden frame and in the transfer window.

const API = new URL("../api/v1/", import.meta.url);

/** Synthetic demo scenario whose payer the bridge reads and pays from. */
export const DEMO_SCENARIO = "rome";
export const DEMO_PAYER_ID = "acc_mario";
export const DEMO_PAYEE_ID = "acc_jorge";

const MAX_CENTS = 1_000_000;

/** What a transfer action takes, both in OpenBank's page and through the bridge. */
export const TRANSFER_INPUT_SCHEMA = {
  type: "object",
  additionalProperties: false,
  required: ["amountCents", "reserveCents", "reference"],
  properties: {
    amountCents: {
      type: "integer",
      minimum: 1,
      maximum: MAX_CENTS,
      description: "Amount to pay in integer cents, from the request, such as 5000 for 50 euros.",
    },
    reserveCents: {
      type: "integer",
      minimum: 0,
      maximum: MAX_CENTS,
      description: "Minimum balance to keep after paying, in integer cents, from the request. 0 when it gives none.",
    },
    reference: {
      type: "string",
      minLength: 1,
      maxLength: 80,
      description: "Payment reference from the request, such as a SplitFlow payment intent id.",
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
 * Sends one transfer from the demo payer to the demo payee.
 * Returns {ok: true, transfer} or {ok: false, reason}. Throws when the outcome is unknown.
 */
export async function createTransfer({ amountCents, reserveCents, reference }, idempotencyKey) {
  const response = await fetch(new URL("transfers", API), {
    method: "POST",
    headers: { "Content-Type": "application/json", "Idempotency-Key": idempotencyKey },
    body: JSON.stringify({
      from_account_id: DEMO_PAYER_ID,
      to_account_id: DEMO_PAYEE_ID,
      amount_cents: amountCents,
      reserve_cents: reserveCents,
      reference,
    }),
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
    description: "Pay the synthetic demo payee from the demo account, in one call. Take amountCents, reserveCents and reference exactly from the request; never compute them. The browser asks the visitor to confirm before it runs, so never ask them to confirm in chat. Returns the transfer id, the amount and the balance after, or ok false with OpenBank's reason, such as the reserve.",
    effect: "irreversible",
    inputSchema: TRANSFER_INPUT_SCHEMA,
    execute: payFromPage,
  };
}

async function payFromPage(args) {
  const result = await createTransfer(args, crypto.randomUUID());
  if (!result.ok) return result;
  const { transfer } = result;
  const after = await getDemoBalance().catch(() => null);
  return {
    ok: true,
    transferId: transfer.id,
    amount: formatCents(transfer.amount_cents),
    balanceAfter: after?.balance ?? "unknown, reload the page to see it",
    reference: transfer.reference,
    synthetic: true,
    note: "Paid. The visitor confirmed it on OpenBank. Reload the page to see the new balance in the accounts.",
  };
}
