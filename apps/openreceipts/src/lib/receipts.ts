import type { Cents } from "@splitflow/domain";

export interface ReceiptLine {
  lineId: string;
  description: string;
  quantity: number;
  unitPriceCents: Cents;
  lineTotalCents: Cents;
}

export interface Receipt {
  receiptId: string;
  merchant: string;
  city: string;
  purchasedAt: string;
  currency: "EUR";
  lines: ReceiptLine[];
  totalCents: Cents;
  /** The card payment as printed on the receipt: the bank movement it should match. */
  payment: { method: "card"; bank: string; bankTxRef: string; amountCents: Cents };
}

function line(lineId: string, description: string, quantity: number, unitPriceCents: Cents): ReceiptLine {
  return { lineId, description, quantity, unitPriceCents, lineTotalCents: quantity * unitPriceCents };
}

function receipt(fields: Omit<Receipt, "totalCents" | "currency" | "payment">, payment: { bank: string; bankTxRef: string }): Receipt {
  const totalCents = fields.lines.reduce((sum, l) => sum + l.lineTotalCents, 0);
  return { ...fields, currency: "EUR", totalCents, payment: { method: "card", ...payment, amountCents: totalCents } };
}

/** Synthetic demo receipts from the Rome trip. Merchants, references and amounts are made up. */
export const DEMO_RECEIPTS: readonly Receipt[] = [
  receipt(
    {
      receiptId: "rcp_rome-trattoria",
      merchant: "Trattoria Sole (demo)",
      city: "Rome",
      purchasedAt: "2026-11-14T21:40:00+01:00",
      lines: [
        line("l1", "Cover charge", 3, 250),
        line("l2", "Cacio e pepe", 2, 1300),
        line("l3", "Carbonara", 1, 1400),
        line("l4", "House red wine, bottle", 1, 2200),
        line("l5", "Sparkling water", 2, 350),
        line("l6", "Tiramisu", 3, 600),
        line("l7", "Espresso", 2, 150),
      ],
    },
    { bank: "OpenBank (demo)", bankTxRef: "obk_card_7f3a21" },
  ),
  receipt(
    {
      receiptId: "rcp_rome-market",
      merchant: "Mercato Demo",
      city: "Rome",
      purchasedAt: "2026-11-15T10:05:00+01:00",
      lines: [
        line("l1", "Bread", 1, 280),
        line("l2", "Prosecco", 1, 1150),
        line("l3", "Fruit", 1, 640),
        line("l4", "Pecorino cheese", 1, 890),
      ],
    },
    { bank: "OpenBank (demo)", bankTxRef: "obk_card_9b04c8" },
  ),
];

export function findReceipt(receiptId: string): Receipt | undefined {
  return DEMO_RECEIPTS.find((r) => r.receiptId === receiptId);
}

export type Confidence = "high" | "medium";

/**
 * How well a bank movement matches a receipt, decided in code: reference and amount both match
 * is high, one of them is medium, neither is no match. A match is a suggestion, not a reconciliation.
 */
export function matchConfidence(receipt: Receipt, movement: { bankTxRef: string; amountCents: Cents }): Confidence | null {
  const sameRef = movement.bankTxRef === receipt.payment.bankTxRef;
  const sameAmount = movement.amountCents === receipt.payment.amountCents;
  if (sameRef && sameAmount) return "high";
  if (sameRef || sameAmount) return "medium";
  return null;
}

/** The receipt as the public API and the agents see it: snake_case, amounts in integer cents. */
export function toReceiptJson(r: Receipt) {
  return {
    receipt_id: r.receiptId,
    merchant: r.merchant,
    city: r.city,
    purchased_at: r.purchasedAt,
    currency: r.currency,
    lines: r.lines.map((l) => ({
      line_id: l.lineId,
      description: l.description,
      quantity: l.quantity,
      unit_price_cents: l.unitPriceCents,
      line_total_cents: l.lineTotalCents,
    })),
    total_cents: r.totalCents,
    payment: { method: r.payment.method, bank: r.payment.bank, bank_tx_ref: r.payment.bankTxRef, amount_cents: r.payment.amountCents },
    synthetic: true,
  };
}
