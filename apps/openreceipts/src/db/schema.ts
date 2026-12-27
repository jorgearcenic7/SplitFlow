import { pgSchema, text, timestamp, unique } from "drizzle-orm/pg-core";

/** OpenReceipts' own schema. Bank and SplitFlow data are referenced by external id only. */
export const receipts = pgSchema("receipts");

export const confidence = receipts.enum("match_confidence", ["high", "medium"]);

/**
 * A suggested link between a receipt and a bank movement, per visitor session. A suggestion is
 * never a reconciliation: nothing here changes a balance or marks anything as paid.
 */
export const matches = receipts.table("matches", {
  id: text().primaryKey(),
  sessionId: text().notNull(),
  receiptId: text().notNull(),
  bankTxRef: text().notNull(),
  confidence: confidence().notNull(),
  createdAt: timestamp({ withTimezone: true }).notNull().defaultNow(),
}, (t) => [unique().on(t.sessionId, t.receiptId, t.bankTxRef)]);
