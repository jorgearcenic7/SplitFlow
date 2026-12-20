import { assertCents } from "@splitflow/domain";
import { asc, eq, inArray, sql } from "drizzle-orm";
import type { Db } from "@/db/client";
import { expenseShares, expenses, groupMembers, groups } from "@/db/schema";
import type { Group, GroupExpense, NewExpense } from "./groups";

export type AddExpenseResult = { ok: true; group: Group } | { ok: false; code: "NOT_FOUND" | "RULE_BROKEN"; message: string };

export async function listGroups(db: Db): Promise<Group[]> {
  const rows = await db.select().from(groups).orderBy(asc(groups.id));
  return assemble(db, rows);
}

export async function getGroup(db: Db, id: string): Promise<Group | null> {
  const rows = await db.select().from(groups).where(eq(groups.id, id));
  return (await assemble(db, rows))[0] ?? null;
}

/** Saves an expense after checking it against the group: members only, shares summing to the amount. */
export async function addExpense(db: Db, groupId: string, expense: NewExpense): Promise<AddExpenseResult> {
  const group = await getGroup(db, groupId);
  if (!group) {
    return { ok: false, code: "NOT_FOUND", message: "Unknown group." };
  }
  const problem = checkExpense(group, expense);
  if (problem) {
    return { ok: false, code: "RULE_BROKEN", message: problem };
  }

  const id = `exp_${crypto.randomUUID()}`;
  await db.transaction(async (tx) => {
    await tx.insert(expenses).values({ id, groupId, description: expense.description, payerId: expense.payerId, amountCents: expense.amountCents });
    await tx.insert(expenseShares).values(expense.shares.map((s) => ({ expenseId: id, memberId: s.memberId, cents: s.cents })));
    await tx.update(groups).set({ version: sql`${groups.version} + 1` }).where(eq(groups.id, groupId));
  });
  return { ok: true, group: (await getGroup(db, groupId))! };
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

async function assemble(db: Db, rows: (typeof groups.$inferSelect)[]): Promise<Group[]> {
  if (rows.length === 0) return [];
  const ids = rows.map((g) => g.id);
  const [members, expenseRows, shareRows] = await Promise.all([
    db.select().from(groupMembers).where(inArray(groupMembers.groupId, ids)).orderBy(asc(groupMembers.position)),
    db.select().from(expenses).where(inArray(expenses.groupId, ids)).orderBy(asc(expenses.seq)),
    db
      .select({ expenseId: expenseShares.expenseId, memberId: expenseShares.memberId, cents: expenseShares.cents })
      .from(expenseShares)
      .innerJoin(expenses, eq(expenses.id, expenseShares.expenseId))
      .where(inArray(expenses.groupId, ids)),
  ]);

  return rows.map((g) => ({
    id: g.id,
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
        }),
      ),
  }));
}
