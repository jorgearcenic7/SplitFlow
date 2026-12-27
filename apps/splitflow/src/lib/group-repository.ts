import { assertCents } from "@splitflow/domain";
import { and, asc, eq, sql, TransactionRollbackError, type SQL } from "drizzle-orm";
import type { Db } from "@/db/client";
import { bankImports, expenseShares, expenses, groupMembers, groups, settlements } from "@/db/schema";
import type { Group, Member, NewExpense } from "./groups";

export type SaveExpenseResult =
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
    orderBy: () => [asc(expenses.createdAt), asc(expenses.seq)],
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
export async function addExpense(db: Db, sessionId: string, slug: string, expense: NewExpense, source?: BankSource): Promise<SaveExpenseResult> {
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
      await tx.insert(expenses).values({ id, groupId, ...expenseRow(expense) });
      await tx.insert(expenseShares).values(shareRows(id, expense));
      if (source) {
        const claimed = await tx
          .insert(bankImports)
          .values({ sessionId, ...source, expenseId: id })
          .onConflictDoNothing()
          .returning({ expenseId: bankImports.expenseId });
        if (claimed.length === 0) tx.rollback();
      }
      await bumpVersion(tx, groupId);
    });
  } catch (error) {
    if (error instanceof TransactionRollbackError) {
      return { ok: false, code: "DUPLICATE", message: "This bank transaction was already imported." };
    }
    throw error;
  }
  return { ok: true, group: (await getGroup(db, sessionId, slug))! };
}

/** Replaces an expense's details. One imported from the bank keeps the payer and amount the bank gave. */
export async function updateExpense(db: Db, sessionId: string, slug: string, expenseId: string, expense: NewExpense): Promise<SaveExpenseResult> {
  const found = await findGroup(db, sessionId, slug);
  const current = found?.group.expenses.find((e) => e.id === expenseId);
  if (!found || !current) {
    return { ok: false, code: "NOT_FOUND", message: "Unknown expense." };
  }
  if (current.bankTxId && (expense.payerId !== current.payerId || expense.amountCents !== current.amountCents)) {
    return { ok: false, code: "RULE_BROKEN", message: "The payer and amount of an imported expense come from Tessel Bank." };
  }
  const problem = checkExpense(found.group, expense);
  if (problem) {
    return { ok: false, code: "RULE_BROKEN", message: problem };
  }
  await db.transaction(async (tx) => {
    await tx.update(expenses).set(expenseRow(expense)).where(eq(expenses.id, expenseId));
    await tx.delete(expenseShares).where(eq(expenseShares.expenseId, expenseId));
    await tx.insert(expenseShares).values(shareRows(expenseId, expense));
    await bumpVersion(tx, found.rowId);
  });
  return { ok: true, group: (await getGroup(db, sessionId, slug))! };
}

/** Deletes an expense. A bank payment it was imported from can be imported again. */
export async function deleteExpense(db: Db, sessionId: string, slug: string, expenseId: string): Promise<SaveExpenseResult> {
  const found = await findGroup(db, sessionId, slug);
  if (!found?.group.expenses.some((e) => e.id === expenseId)) {
    return { ok: false, code: "NOT_FOUND", message: "Unknown expense." };
  }
  await db.transaction(async (tx) => {
    await tx.delete(expenses).where(eq(expenses.id, expenseId));
    await bumpVersion(tx, found.rowId);
  });
  return { ok: true, group: (await getGroup(db, sessionId, slug))! };
}

/** Creates an empty group in the visitor's session. */
export async function createGroup(db: Db, sessionId: string, name: string, members: readonly Member[]): Promise<Group> {
  const id = `grp_${crypto.randomUUID()}`;
  const slug = `group-${crypto.randomUUID().slice(0, 8)}`;
  await db.transaction(async (tx) => {
    await tx.insert(groups).values({ id, sessionId, slug, name });
    await tx.insert(groupMembers).values(members.map((m, position) => ({ groupId: id, memberId: m.id, name: m.name, position })));
  });
  return (await getGroup(db, sessionId, slug))!;
}

const expenseRow = ({ description, payerId, amountCents, date }: NewExpense) => ({ description, payerId, amountCents, createdAt: new Date(date) });

const shareRows = (expenseId: string, { shares }: NewExpense) => shares.map(({ memberId, cents }) => ({ expenseId, memberId, cents }));

const bumpVersion = (db: Pick<Db, "update">, groupId: string) =>
  db.update(groups).set({ version: sql`${groups.version} + 1` }).where(eq(groups.id, groupId));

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
      date: e.createdAt.toISOString().slice(0, 10),
      shares: e.shares,
      bankTxId: e.bankImport?.externalTxId,
    })),
    payments: row.settlements.map((s) => ({ fromId: s.fromId, toId: s.toId, cents: s.amountCents })),
  };
}
