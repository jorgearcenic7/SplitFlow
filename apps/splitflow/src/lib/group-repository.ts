import { assertCents } from "@splitflow/domain";
import { and, asc, eq, sql, TransactionRollbackError, type SQL } from "drizzle-orm";
import type { Db } from "@/db/client";
import { bankImports, expenseShares, expenses, groupMembers, groups, settlements } from "@/db/schema";
import type { Group, NewExpense } from "./groups";

export type AddExpenseResult =
  | { ok: true; group: Group }
  | { ok: false; code: "NOT_FOUND" | "RULE_BROKEN" | "DUPLICATE"; message: string };

/** The bank transaction an expense was imported from. */
export interface BankSource {
  provider: "openbank";
  externalTxId: string;
}

/** Everything the page and the agent see of a group. */
const GROUP_DETAILS = {
  members: { columns: { memberId: true, name: true }, orderBy: asc(groupMembers.position) },
  expenses: {
    orderBy: asc(expenses.seq),
    with: { shares: { columns: { memberId: true, cents: true } }, bankImport: { columns: { externalTxId: true } } },
  },
  settlements: { orderBy: asc(settlements.createdAt) },
} as const;

const selectGroups = (db: Db, filter: SQL | undefined) =>
  db.query.groups.findMany({ where: filter, orderBy: asc(groups.slug), with: GROUP_DETAILS });

type GroupRow = Awaited<ReturnType<typeof selectGroups>>[number];

/** The groups of one visitor's demo session. */
export async function listGroups(db: Db, sessionId: string): Promise<Group[]> {
  return (await selectGroups(db, eq(groups.sessionId, sessionId))).map(toGroup);
}

export async function getGroup(db: Db, sessionId: string, slug: string): Promise<Group | null> {
  return (await findGroup(db, sessionId, slug))?.group ?? null;
}

/** The group with its internal database id, for writes that reference it. */
export async function findGroup(db: Db, sessionId: string, slug: string): Promise<{ rowId: string; group: Group } | null> {
  const [row] = await selectGroups(db, and(eq(groups.sessionId, sessionId), eq(groups.slug, slug)));
  return row ? { rowId: row.id, group: toGroup(row) } : null;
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
  const groupId = found.rowId;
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

function toGroup(row: GroupRow): Group {
  return {
    id: row.slug,
    name: row.name,
    version: row.version,
    members: row.members.map((m) => ({ id: m.memberId, name: m.name })),
    expenses: row.expenses.map((e) => ({
      id: e.id,
      description: e.description,
      payerId: e.payerId,
      amountCents: e.amountCents,
      shares: e.shares,
      bankTxId: e.bankImport?.externalTxId,
    })),
    payments: row.settlements.map((s) => ({ fromId: s.fromId, toId: s.toId, cents: s.amountCents })),
  };
}
