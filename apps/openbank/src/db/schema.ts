import { sql } from "drizzle-orm";
import { bigint, check, integer, pgSchema, text, timestamp, unique } from "drizzle-orm/pg-core";

/** Tessel Bank's own schema. SplitFlow data is referenced by external id only, never by foreign key. */
export const bank = pgSchema("bank");

const cents = () => bigint({ mode: "number" }).notNull();
const createdAt = () => timestamp({ withTimezone: true }).notNull().defaultNow();

/** One visitor's copy of the demo bank. Deleting it deletes the visitor's accounts and transfers. */
export const demoSessions = bank.table("demo_sessions", {
  id: text().primaryKey(),
  createdAt: createdAt(),
});

export const accounts = bank.table("accounts", {
  id: text().primaryKey(),
  sessionId: text()
    .notNull()
    .references(() => demoSessions.id, { onDelete: "cascade" }),
  holder: text().notNull(),
  /** The SplitFlow member this demo account is linked to, once per session. */
  splitflowMemberId: text().notNull(),
  balanceCents: cents(),
  /** Increments on every balance change, so a snapshot can tell it is stale. */
  version: integer().notNull().default(0),
}, (t) => [check("balance_not_negative", sql`${t.balanceCents} >= 0`), unique().on(t.sessionId, t.splitflowMemberId)]);

export const transfers = bank.table("transfers", {
  id: text().primaryKey(),
  fromAccountId: text()
    .notNull()
    .references(() => accounts.id, { onDelete: "cascade" }),
  toAccountId: text()
    .notNull()
    .references(() => accounts.id, { onDelete: "cascade" }),
  amountCents: cents(),
  reserveCents: cents(),
  /** The SplitFlow payment intent this transfer pays. One transfer per intent. */
  intentId: text().notNull().unique(),
  idempotencyKey: text().notNull().unique(),
  createdAt: createdAt(),
});

/** A synthetic card payment from the demo trip. History only: the seeded balance already includes it. */
export const cardTransactions = bank.table("card_transactions", {
  id: text().primaryKey(),
  accountId: text()
    .notNull()
    .references(() => accounts.id, { onDelete: "cascade" }),
  description: text().notNull(),
  /** What the card paid, as a positive number of cents. */
  amountCents: cents(),
  currency: text().notNull().default("EUR"),
  bookedAt: timestamp({ withTimezone: true }).notNull(),
});

/** One side of a transfer. The two entries of a transfer always sum to zero. */
export const ledgerEntries = bank.table("ledger_entries", {
  seq: integer().primaryKey().generatedAlwaysAsIdentity(),
  id: text().notNull().unique(),
  transferId: text()
    .notNull()
    .references(() => transfers.id, { onDelete: "cascade" }),
  accountId: text()
    .notNull()
    .references(() => accounts.id, { onDelete: "cascade" }),
  amountCents: bigint({ mode: "number" }).notNull(),
  createdAt: createdAt(),
});
