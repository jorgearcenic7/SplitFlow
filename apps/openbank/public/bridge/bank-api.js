// Tessel Bank's API as the agent actions use it. Runs on Tessel Bank's origin only: in the page,
// in the bridge's hidden frame and in the transfer window.

const API = new URL("../api/v1/", import.meta.url);

/** Synthetic demo scenario whose payer the bridge reads. */
export const DEMO_SCENARIO = "rome";

/** What a transfer action takes, both in Tessel Bank's page and through the bridge: only the intent id. */
export const TRANSFER_INPUT_SCHEMA = {
  type: "object",
  additionalProperties: false,
  required: ["intentId"],
  properties: {
    intentId: {
      type: "string",
      // The runtime's schema subset has no "pattern": Tessel Bank's server checks the format (isIntentId).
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

/**
 * { separateDemo: true } in a partner's frame when the browser blocks third-party cookies: the frame then has its own
 * copy of the demo, without what the visitor did in Tessel Bank's window. Partners can tell the visitor.
 */
async function separateDemo() {
  if (window.top === window || !document.hasStorageAccess) return {};
  return (await document.hasStorageAccess()) ? {} : { separateDemo: true };
}

/** The demo payer's balance snapshot. Throws when the bank cannot be read. */
export async function getDemoBalance() {
  const response = await fetch(new URL(`demo/snapshots/${DEMO_SCENARIO}`, API));
  if (!response.ok) {
    throw new Error(`Tessel Bank answered ${response.status}.`);
  }
  const snapshot = await response.json();
  return {
    holder: snapshot.holder,
    balance: formatCents(snapshot.balance_cents),
    balanceCents: snapshot.balance_cents,
    accountId: snapshot.account_id,
    snapshotId: snapshot.snapshot_id,
    expiresAt: snapshot.expires_at,
    synthetic: true,
  };
}

/**
 * How much of an amount the demo payer can pay now and still keep the reserve. This is all a partner
 * learns: never the balance. Throws when the bank cannot answer.
 */
async function getPayableAmount({ amountCents, reserveCents }) {
  const query = new URLSearchParams({ amount_cents: amountCents, reserve_cents: reserveCents });
  const response = await fetch(new URL(`demo/payable?${query}`, API));
  if (!response.ok) {
    throw new Error(`Tessel Bank answered ${response.status}.`);
  }
  const { payable_cents, reserve_cents } = await response.json();
  return { payable: formatCents(payable_cents), payableCents: payable_cents, reserveCents: reserve_cents, synthetic: true, ...(await separateDemo()) };
}

/** The demo payer's card payments, newest first. Throws when the bank cannot be read. */
export async function listDemoTransactions() {
  const { accountId } = await getDemoBalance();
  const response = await fetch(new URL(`accounts/${encodeURIComponent(accountId)}/transactions`, API));
  if (!response.ok) {
    throw new Error(`Tessel Bank answered ${response.status}.`);
  }
  const body = await response.json();
  return {
    transactions: body.transactions.map((t) => ({
      id: t.id,
      date: t.booked_at.slice(0, 10),
      description: t.description,
      amount: formatCents(t.amount_cents),
      amountCents: t.amount_cents,
    })),
    synthetic: true,
    ...(await separateDemo()),
  };
}

/**
 * A SplitFlow payment intent as Tessel Bank would pay it now. Tessel Bank's server verifies it with
 * SplitFlow and checks the balance and reserve. Returns {ok: true, payment} or {ok: false, reason}.
 */
export async function getPaymentIntent(intentId) {
  const response = await fetch(new URL(`payment-intents/${encodeURIComponent(intentId)}`, API));
  const body = await response.json().catch(() => null);
  if (!response.ok) {
    return { ok: false, reason: body?.error?.message ?? `Tessel Bank answered ${response.status}.` };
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
 * Pays a SplitFlow payment intent. Tessel Bank's server verifies it with SplitFlow again first.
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
  throw new Error(`Tessel Bank answered ${response.status}; the transfer may or may not have been made.`);
}

/** The balance read, for Tessel Bank's own page only. The bridge never shares it. */
export function balanceAction() {
  return {
    name: "get_demo_balance",
    description: "Read the synthetic demo account's current balance at Tessel Bank, with a snapshot id. Changes nothing. Call it before answering about the balance. A snapshot never authorizes a payment: the bank checks the balance again when the visitor confirms.",
    effect: "read",
    inputSchema: { type: "object", properties: {}, additionalProperties: false },
    execute: getDemoBalance,
  };
}

const CENTS = { type: "integer", minimum: 0, maximum: 10_000_000 };

/** What a partner asks instead of the balance, shared by the page's actions and the bridge. */
export function payableAction() {
  return {
    name: "get_payable_amount",
    description: "Ask how much of an amount the synthetic demo account can pay now while keeping a reserve. Changes nothing. Tessel Bank works it out and returns only that amount, payable and payableCents, never the balance. Take both numbers from the request. It never authorizes a payment: the bank checks again when the visitor confirms.",
    effect: "read",
    inputSchema: {
      type: "object",
      additionalProperties: false,
      required: ["amountCents", "reserveCents"],
      properties: {
        amountCents: { ...CENTS, description: "What the visitor owes, in integer cents, such as 12000." },
        reserveCents: { ...CENTS, description: "What must stay in the account, in integer cents, such as 3000. 0 when the request gives none." },
      },
    },
    execute: getPayableAmount,
  };
}

/** The card payments read, shared by the page's actions and the bridge. */
export function transactionsAction() {
  return {
    name: "list_transactions",
    description: "List the synthetic demo account's card payments at Tessel Bank, newest first: transaction id (tx_...), date, description and amount in cents. Changes nothing. Partners import a payment by its transaction id; the amount always comes from Tessel Bank.",
    effect: "read",
    inputSchema: { type: "object", properties: {}, additionalProperties: false },
    execute: listDemoTransactions,
  };
}

/**
 * The transfer for Tessel Bank's own page. The visitor is already on the bank, so the
 * runtime's confirmation dialog for an irreversible action is the bank's confirmation.
 */
export function pageTransferAction() {
  return {
    name: "authorize_transfer",
    description: "Pay a SplitFlow payment intent from the synthetic demo account, in one call. Take intentId exactly from the request. Tessel Bank reads the amount, reserve and payee from SplitFlow itself, so never pass or compute amounts. The browser asks the visitor to confirm before it runs, so never ask them to confirm in chat. Returns the transfer id and the amount, or ok false with Tessel Bank's reason, such as an expired intent or the reserve.",
    effect: "irreversible",
    inputSchema: TRANSFER_INPUT_SCHEMA,
    execute: payFromPage,
  };
}

async function payFromPage(args) {
  const result = await createTransfer(args.intentId, crypto.randomUUID());
  if (!result.ok) return result;
  const { transfer } = result;
  return {
    ok: true,
    transferId: transfer.id,
    amount: formatCents(transfer.amount_cents),
    intentId: transfer.intent_id,
    synthetic: true,
    note: "Paid. The visitor confirmed it on Tessel Bank. Reload the page to see the new balance in the accounts.",
  };
}
