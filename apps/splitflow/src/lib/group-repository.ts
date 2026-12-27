import { assertCents } from "@splitflow/domain";
import { and, asc, eq, inArray, sql, TransactionRollbackError } from "drizzle-orm";
import type { Db } from "@/db/client";
import { bankImports, expenseShares, expenses, groupMembers, groups, settlements } from "@/db/schema";
import type { Group, GroupExpense, NewExpense } from "./groups";

export type AddExpenseResult =
  | { ok: true; group: Group }
  | { ok: false; code: "NOT_FOUND" | "RULE_BROKEN" | "DUPLICATE"; message: string };

/** The bank transaction an expense was imported from. */
export interface BankSource {
  provider: "openbank";
  externalTxId: string;
}

/** A group as the database keeps it: `id` is internal, `slug` is the id the page and the agent see. */
export type GroupRow = typeof groups.$inferSelect;

/** The groups of one visitor's demo session. */
export async function listGroups(db: Db, sessionId: string): Promise<Group[]> {
  const rows = await db.select().from(groups).where(eq(groups.sessionId, sessionId)).orderBy(asc(groups.slug));
  return assemble(db, rows);
}

export async function getGroup(db: Db, sessionId: string, slug: string): Promise<Group | null> {
  return (await findGroup(db, sessionId, slug))?.group ?? null;
}

/** The group with its database row, for writes that reference the row's internal id. */
export async function findGroup(db: Db, sessionId: string, slug: string): Promise<{ row: GroupRow; group: Group } | null> {
  const [row] = await db
    .select()
    .from(groups)
    .where(and(eq(groups.sessionId, sessionId), eq(groups.slug, slug)));
  // assemble returns one group per row.
  return row ? { row, group: (await assemble(db, [row]))[0]! } : null;
}

/**
 * Saves an expense after checking it against the group: members only, shares summing to the amount.
 * With a bank source, the expense is saved only if that transaction was never imported in this session.
 */
export async function addExpense(db: Db, sessionId: string, slug: string, expense: NewExpense, source?: BankSource): Promise<AddExpenseResult> {
  const found = await findGroup(db, sessionId, slug);
  if (!found) {
    return { ok: false, code: "NOT_FOUND", message: "Unknown group." };
  }
  const problem = checkExpense(found.group, expense);
  if (problem) {
    return { ok: false, code: "RULE_BROKEN", message: problem };
  }

  const id = `exp_${crypto.randomUUID()}`;
  const groupId = found.row.id;
  try {
    await db.transaction(async (tx) => {
      await tx.insert(expenses).values({ id, groupId, description: expense.description, payerId: expense.payerId, amountCents: expense.amountCents });
      await tx.insert(expenseShares).values(expense.shares.map((s) => ({ expenseId: id, memberId: s.memberId, cents: s.cents })));
      if (source) {
        const claimed = await tx
          .insert(bankImports)
          .values({ sessionId, ...source, expenseId: id })
          .onConflictDoNothing()
          .returning({ expenseId: bankImports.expenseId });
        if (claimed.length === 0) tx.rollback();
      }
      await tx.update(groups).set({ version: sql`${groups.version} + 1` }).where(eq(groups.id, groupId));
    });
  } catch (error) {
    if (error instanceof TransactionRollbackError) {
      return { ok: false, code: "DUPLICATE", message: "This bank transaction was already imported." };
    }
    throw error;
  }
  return { ok: true, group: (await getGroup(db, sessionId, slug))! };
}

function checkExpense(group: Group, { description, payerId, amountCents, shares }: NewExpense): string | null {
  const members = new Set(group.members.map((m) => m.id));
  try {
    [amountCents, ...shares.map((s) => s.cents)].forEach((value) => assertCents(value));
  } catch {
    return "Amounts must be whole, non-negative numbers of cents.";
  }
  if (description.trim().length === 0) return "Add a description.";
  if (amountCents <= 0) return "The amount must be greater than zero.";
  if (!members.has(payerId)) return "The payer must be a member of the group.";
  if (shares.some((s) => !members.has(s.memberId))) return "Every share must belong to a member of the group.";
  if (new Set(shares.map((s) => s.memberId)).size !== shares.length) return "Each member can have one share only.";
  if (shares.reduce((sum, s) => sum + s.cents, 0) !== amountCents) return "The shares must add up to the amount.";
  return null;
}

async function assemble(db: Db, rows: GroupRow[]): Promise<Group[]> {
  if (rows.length === 0) return [];
  const ids = rows.map((g) => g.id);
  const [members, expenseRows, shareRows, settlementRows, importRows] = await Promise.all([
    db.select().from(groupMembers).where(inArray(groupMembers.groupId, ids)).orderBy(asc(groupMembers.position)),
    db.select().from(expenses).where(inArray(expenses.groupId, ids)).orderBy(asc(expenses.seq)),
    db
      .select({ expenseId: expenseShares.expenseId, memberId: expenseShares.memberId, cents: expenseShares.cents })
      .from(expenseShares)
      .innerJoin(expenses, eq(expenses.id, expenseShares.expenseId))
      .where(inArray(expenses.groupId, ids)),
    db.select().from(settlements).where(inArray(settlements.groupId, ids)).orderBy(asc(settlements.createdAt)),
    db
      .select({ expenseId: bankImports.expenseId, externalTxId: bankImports.externalTxId })
      .from(bankImports)
      .innerJoin(expenses, eq(expenses.id, bankImports.expenseId))
      .where(inArray(expenses.groupId, ids)),
  ]);
  const bankTxIds = new Map(importRows.map((i) => [i.expenseId, i.externalTxId]));

  return rows.map((g) => ({
    id: g.slug,
    name: g.name,
    version: g.version,
    members: members.filter((m) => m.groupId === g.id).map((m) => ({ id: m.memberId, name: m.name })),
    expenses: expenseRows
      .filter((e) => e.groupId === g.id)
      .map(
        (e): GroupExpense => ({
          id: e.id,
          description: e.description,
          payerId: e.payerId,
          amountCents: e.amountCents,
          shares: shareRows.filter((s) => s.expenseId === e.id).map((s) => ({ memberId: s.memberId, cents: s.cents })),
          bankTxId: bankTxIds.get(e.id),
        }),
      ),
    payments: settlementRows
      .filter((p) => p.groupId === g.id)
      .map((p) => ({ fromId: p.fromId, toId: p.toId, cents: p.amountCents })),
  }));
}
