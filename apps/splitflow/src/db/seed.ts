import { DEMO_GROUPS } from "@/lib/groups";
import type { Db } from "./client";
import { expenseShares, expenses, groupMembers, groups } from "./schema";

/** Inserts the synthetic demo groups once. Existing rows are left alone. */
export async function seed(db: Db): Promise<void> {
  await db.transaction(async (tx) => {
    for (const group of DEMO_GROUPS) {
      const inserted = await tx
        .insert(groups)
        .values({ id: group.id, name: group.name })
        .onConflictDoNothing()
        .returning({ id: groups.id });
      if (inserted.length === 0) continue;

      await tx.insert(groupMembers).values(group.members.map((m, position) => ({ groupId: group.id, memberId: m.id, name: m.name, position })));
      for (const e of group.expenses) {
        await tx.insert(expenses).values({ id: e.id, groupId: group.id, description: e.description, payerId: e.payerId, amountCents: e.amountCents });
        await tx.insert(expenseShares).values(e.shares.map((s) => ({ expenseId: e.id, memberId: s.memberId, cents: s.cents })));
      }
    }
  });
}
