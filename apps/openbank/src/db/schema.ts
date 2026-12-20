import { sql } from "drizzle-orm";
import { bigint, check, integer, pgSchema, text, timestamp } from "drizzle-orm/pg-core";

/** OpenBank's own schema. SplitFlow data is referenced by external id only, never by foreign key. */
export const bank = pgSchema("bank");

const cents = () => bigint({ mode: "number" }).notNull();
const createdAt = () => timestamp({ withTimezone: true }).notNull().defaultNow();

export const accounts = bank.table("accounts", {
  id: text().primaryKey(),
  holder: text().notNull(),
  /** The SplitFlow member this demo account is linked to. */
  splitflowMemberId: text().unique(),
  balanceCents: cents(),
  /** Increments on every balance change, so a snapshot can tell it is stale. */
  version: integer().notNull().default(0),
}, (t) => [check("balance_not_negative", sql`${t.balanceCents} >= 0`)]);

export const transfers = bank.table("transfers", {
  id: text().primaryKey(),
  fromAccountId: text().notNull().references(() => accounts.id),
  toAccountId: text().notNull().references(() => accounts.id),
  amountCents: cents(),
  reserveCents: cents(),
  /** The SplitFlow payment intent this transfer pays. One transfer per intent. */
  intentId: text().notNull().unique(),
  idempotencyKey: text().notNull().unique(),
  createdAt: createdAt(),
});

/** One side of a transfer. The two entries of a transfer always sum to zero. */
export const ledgerEntries = bank.table("ledger_entries", {
  seq: integer().primaryKey().generatedAlwaysAsIdentity(),
  id: text().notNull().unique(),
  transferId: text().notNull().references(() => transfers.id),
  accountId: text().notNull().references(() => accounts.id),
  amountCents: bigint({ mode: "number" }).notNull(),
  createdAt: createdAt(),
});
