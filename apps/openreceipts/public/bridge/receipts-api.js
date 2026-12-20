// OpenReceipts' API as the agent actions use it. Runs on OpenReceipts' origin only: in the page,
// in the bridge's hidden frame and in the match window.

const API = new URL("../api/v1/", import.meta.url);
const MAX_CENTS = 10_000_000;

const RECEIPT_ID = {
  type: "string",
  minLength: 4,
  maxLength: 64,
  description: "Receipt id exactly as the request or the visitor gives it, such as rcp_rome-trattoria.",
};

export const RECEIPT_INPUT_SCHEMA = {
  type: "object",
  additionalProperties: false,
  required: ["receiptId"],
  properties: { receiptId: RECEIPT_ID },
};

export const MATCH_INPUT_SCHEMA = {
  type: "object",
  additionalProperties: false,
  required: ["receiptId", "bankTxRef", "amountCents"],
  properties: {
    receiptId: RECEIPT_ID,
    bankTxRef: { type: "string", minLength: 1, maxLength: 64, description: "Reference of the bank movement, exactly as given, such as obk_card_7f3a21." },
    amountCents: { type: "integer", minimum: 0, maximum: MAX_CENTS, description: "Amount of the bank movement in integer cents, exactly as given, such as 9750 for 97.50 euros." },
  },
};

const money = new Intl.NumberFormat("en-IE", { style: "currency", currency: "EUR" });

/** Formats integer cents for people, such as "€97.50". */
export function formatCents(cents) {
  return money.format(cents / 100);
}

/** A receipt with its lines. Returns {ok: true, receipt} or {ok: false, reason}; throws when OpenReceipts cannot be read. */
export async function getReceipt(receiptId) {
  const response = await fetch(new URL(`demo/receipts/${encodeURIComponent(receiptId)}`, API));
  const body = await response.json().catch(() => null);
  if (response.status === 404) {
    return { ok: false, reason: body?.error?.message ?? `There is no receipt "${receiptId}".` };
  }
  if (!response.ok || !body?.receipt) {
    throw new Error(`OpenReceipts answered ${response.status}.`);
  }
  const r = body.receipt;
  return {
    ok: true,
    receipt: {
      receiptId: r.receipt_id,
      merchant: r.merchant,
      purchasedAt: r.purchased_at,
      lines: r.lines.map((l) => ({
        lineId: l.line_id,
        description: l.description,
        quantity: l.quantity,
        lineTotalCents: l.line_total_cents,
        lineTotal: formatCents(l.line_total_cents),
      })),
      totalCents: r.total_cents,
      total: formatCents(r.total_cents),
      payment: { bank: r.payment.bank, bankTxRef: r.payment.bank_tx_ref, amountCents: r.payment.amount_cents },
      synthetic: true,
    },
  };
}

/**
 * Saves a suggested match. OpenReceipts decides the confidence. Returns {ok: true, match} or
 * {ok: false, reason}. Throws when the outcome is unknown.
 */
export async function saveMatch({ receiptId, bankTxRef, amountCents }) {
  const response = await fetch(new URL("matches", API), {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ receipt_id: receiptId, bank_tx_ref: bankTxRef, amount_cents: amountCents }),
  });
  const body = await response.json().catch(() => null);
  if (response.ok && body?.match) {
    const m = body.match;
    return {
      ok: true,
      match: { matchId: m.id, receiptId: m.receipt_id, bankTxRef: m.bank_tx_ref, confidence: m.confidence, status: m.status },
      note: "Saved as a suggestion. It is not a reconciliation: no balance changed and nothing is marked as paid.",
    };
  }
  if (response.status >= 400 && response.status < 500 && body?.error) {
    return { ok: false, reason: body.error.message };
  }
  throw new Error(`OpenReceipts answered ${response.status}; the match may or may not have been saved.`);
}

/** The receipt read, shared by the page's actions and the bridge. */
export function receiptAction() {
  return {
    name: "get_demo_receipt",
    description: "Read a synthetic demo receipt at OpenReceipts by its id: merchant, each line with lineId, description, quantity and total in cents, the receipt total and the card payment's bank reference. Changes nothing. Call it before answering about a receipt.",
    effect: "read",
    inputSchema: RECEIPT_INPUT_SCHEMA,
    execute: (args) => getReceipt(args.receiptId),
  };
}

export const MATCH_DESCRIPTION = "Save a suggested match between a receipt and a bank movement, in one call. Take receiptId, bankTxRef and amountCents exactly from the request; never compute them. OpenReceipts compares them with the receipt and decides the confidence (high or medium), or refuses when neither the reference nor the amount matches. A match is a suggestion, not a reconciliation: it pays nothing and changes no balance.";

/** The match for OpenReceipts' own page, where the runtime's dialog asks the visitor first. */
export function pageMatchAction() {
  return {
    name: "propose_match",
    description: `${MATCH_DESCRIPTION} The browser asks the visitor to confirm before it runs, so never ask them in chat.`,
    effect: "irreversible",
    inputSchema: MATCH_INPUT_SCHEMA,
    execute: saveMatch,
  };
}
