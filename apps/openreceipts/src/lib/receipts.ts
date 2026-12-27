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
}

function line(lineId: string, description: string, quantity: number, unitPriceCents: Cents): ReceiptLine {
  return { lineId, description, quantity, unitPriceCents, lineTotalCents: quantity * unitPriceCents };
}

function receipt(fields: Omit<Receipt, "totalCents" | "currency">): Receipt {
  return { ...fields, currency: "EUR", totalCents: fields.lines.reduce((sum, l) => sum + l.lineTotalCents, 0) };
}

/**
 * Synthetic demo receipts from the Rome trip. Merchants and amounts are made up. The taxi and the
 * supermarket are the card payments OpenBank's demo account shows; the dinner was paid in cash.
 */
export const DEMO_RECEIPTS: readonly Receipt[] = [
  receipt({
    receiptId: "rcp_rome-trattoria",
    merchant: "Trattoria Sole (demo)",
    city: "Rome",
    purchasedAt: "2026-12-04T21:40:00+01:00",
    lines: [
      line("l1", "Cover charge", 3, 250),
      line("l2", "Cacio e pepe", 2, 1300),
      line("l3", "Carbonara", 1, 1400),
      line("l4", "House red wine, bottle", 1, 2200),
      line("l5", "Sparkling water", 2, 350),
      line("l6", "Tiramisu", 3, 600),
      line("l7", "Espresso", 2, 150),
    ],
  }),
  receipt({
    receiptId: "rcp_rome-supermarket",
    merchant: "Supermercato Demo",
    city: "Rome",
    purchasedAt: "2026-12-05T19:45:00+01:00",
    lines: [
      line("l1", "Still water, 6 bottles", 1, 420),
      line("l2", "Crisps", 2, 250),
      line("l3", "Biscuits", 1, 380),
      line("l4", "Fruit", 1, 500),
    ],
  }),
  receipt({
    receiptId: "rcp_rome-taxi",
    merchant: "Taxi Roma Demo",
    city: "Rome",
    purchasedAt: "2026-12-04T11:20:00+01:00",
    lines: [line("l1", "Fixed fare, Fiumicino airport to city centre", 1, 5000), line("l2", "Luggage", 2, 200)],
  }),
];

export function findReceipt(receiptId: string): Receipt | undefined {
  return DEMO_RECEIPTS.find((r) => r.receiptId === receiptId);
}

export type Confidence = "high" | "medium";

/** A card payment as OpenBank's backend reports it. */
export interface CardPayment {
  id: string;
  amountCents: Cents;
  bookedAt: Date;
}

const romeDay = (date: Date) => date.toLocaleDateString("en-CA", { timeZone: "Europe/Rome" });

/**
 * How well an OpenBank card payment matches a receipt, decided in code: same amount on the same day
 * in Rome is high, same amount on another day is medium, another amount is no match. A match is a
 * suggestion, not a reconciliation.
 */
export function matchConfidence(receipt: Receipt, payment: CardPayment): Confidence | null {
  if (payment.amountCents !== receipt.totalCents) return null;
  return romeDay(payment.bookedAt) === romeDay(new Date(receipt.purchasedAt)) ? "high" : "medium";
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
    synthetic: true,
  };
}
