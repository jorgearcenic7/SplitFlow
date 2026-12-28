import { relations } from "drizzle-orm";
import { bigint, integer, pgSchema, primaryKey, text, timestamp, unique } from "drizzle-orm/pg-core";

/** SplitFlow's own schema. Bank data is referenced by external id only, never by foreign key. */
export const splitflow = pgSchema("splitflow");

const cents = () => bigint({ mode: "number" }).notNull();
const createdAt = () => timestamp({ withTimezone: true }).notNull().defaultNow();

/** One visitor's copy of the demo. Deleting it deletes everything the visitor did. */
export const demoSessions = splitflow.table("demo_sessions", {
  id: text().primaryKey(),
  createdAt: createdAt(),
});

export const groups = splitflow.table(
  "groups",
  {
    id: text().primaryKey(),
    sessionId: text()
      .notNull()
      .references(() => demoSessions.id, { onDelete: "cascade" }),
    /** The id the page and the agent use, such as "rome". Unique within a session. */
    slug: text().notNull(),
    name: text().notNull(),
    /** Increments with every expense, so a plan records which balances it was made from. */
    version: integer().notNull().default(0),
  },
  (t) => [unique().on(t.sessionId, t.slug)],
);

export const groupMembers = splitflow.table(
  "group_members",
  {
    groupId: text()
      .notNull()
      .references(() => groups.id, { onDelete: "cascade" }),
    memberId: text().notNull(),
    name: text().notNull(),
    position: integer().notNull(),
  },
  (t) => [primaryKey({ columns: [t.groupId, t.memberId] })],
);

export const expenses = splitflow.table("expenses", {
  seq: integer().primaryKey().generatedAlwaysAsIdentity(),
  id: text().notNull().unique(),
  groupId: text()
      .notNull()
      .references(() => groups.id, { onDelete: "cascade" }),
  description: text().notNull(),
  payerId: text().notNull(),
  amountCents: cents(),
  /** The day it was paid, at midnight UTC. */
  createdAt: createdAt(),
});

export const expenseShares = splitflow.table(
  "expense_shares",
  {
    expenseId: text()
      .notNull()
      .references(() => expenses.id, { onDelete: "cascade" }),
    memberId: text().notNull(),
    cents: cents(),
  },
  (t) => [primaryKey({ columns: [t.expenseId, t.memberId] })],
);

/** What a plan asks the bank to pay. Immutable: never updated, only read by Tessel Bank (S2S). */
export const paymentIntents = splitflow.table("payment_intents", {
  id: text().primaryKey(),
  groupId: text()
      .notNull()
      .references(() => groups.id, { onDelete: "cascade" }),
  groupVersion: integer().notNull(),
  payerId: text().notNull(),
  payeeId: text().notNull(),
  debtCents: cents(),
  amountCents: cents(),
  reserveCents: cents(),
  /** Not written since the bank stopped sharing balances. Kept, optional, so the version before still runs. */
  bankBalanceCents: bigint({ mode: "number" }),
  currency: text().notNull().default("EUR"),
  createdAt: createdAt(),
  expiresAt: timestamp({ withTimezone: true }).notNull(),
});

/** A payment intent the bank confirmed it paid (S2S). Counts in the group's balances; applied once per intent. */
export const settlements = splitflow.table("settlements", {
  intentId: text()
    .primaryKey()
    .references(() => paymentIntents.id, { onDelete: "cascade" }),
  groupId: text()
    .notNull()
    .references(() => groups.id, { onDelete: "cascade" }),
  fromId: text().notNull(),
  toId: text().notNull(),
  amountCents: cents(),
  /** Tessel Bank's transfer id. */
  transferRef: text().notNull().unique(),
  createdAt: createdAt(),
});

/**
 * What the agents, our code, the visitor and the bank did in a visitor's session, newest last.
 * Only fixed labels, tool names and ids: never chat text, model output or keys.
 */
export const agentActivity = splitflow.table("agent_activity", {
  seq: integer().primaryKey().generatedAlwaysAsIdentity(),
  sessionId: text()
    .notNull()
    .references(() => demoSessions.id, { onDelete: "cascade" }),
  /** Who acted: "agent", "code", "person" or "bank". */
  actor: text().notNull(),
  step: text().notNull(),
  tool: text(),
  /** The action's effect when it is a site action: "read", "write" or "irreversible". */
  effect: text(),
  authorizedBy: text(),
  outcome: text().notNull(),
  /** Payment intent or transfer id. */
  ref: text(),
  /** Set for events that must appear once, such as a reconciled intent. */
  dedupeKey: text().unique(),
  createdAt: createdAt(),
});

/**
 * A bank transaction imported as an expense. The key makes an import happen once per demo session,
 * whichever group it went to; deleting the expense or the session frees it.
 */
export const bankImports = splitflow.table(
  "bank_imports",
  {
    sessionId: text()
      .notNull()
      .references(() => demoSessions.id, { onDelete: "cascade" }),
    provider: text().notNull(),
    /** The bank's transaction id, such as Tessel Bank's tx_... */
    externalTxId: text().notNull(),
    expenseId: text()
      .notNull()
      .unique()
      .references(() => expenses.id, { onDelete: "cascade" }),
    createdAt: createdAt(),
  },
  (t) => [primaryKey({ columns: [t.sessionId, t.provider, t.externalTxId] })],
);

// What a group is read with, in one query (src/lib/group-repository.ts).
export const groupRelations = relations(groups, ({ many }) => ({
  members: many(groupMembers),
  expenses: many(expenses),
  settlements: many(settlements),
}));
export const groupMemberRelations = relations(groupMembers, ({ one }) => ({
  group: one(groups, { fields: [groupMembers.groupId], references: [groups.id] }),
}));
export const expenseRelations = relations(expenses, ({ one, many }) => ({
  group: one(groups, { fields: [expenses.groupId], references: [groups.id] }),
  shares: many(expenseShares),
  bankImport: one(bankImports),
}));
export const expenseShareRelations = relations(expenseShares, ({ one }) => ({
  expense: one(expenses, { fields: [expenseShares.expenseId], references: [expenses.id] }),
}));
export const settlementRelations = relations(settlements, ({ one }) => ({
  group: one(groups, { fields: [settlements.groupId], references: [groups.id] }),
}));
export const bankImportRelations = relations(bankImports, ({ one }) => ({
  expense: one(expenses, { fields: [bankImports.expenseId], references: [expenses.id] }),
}));
