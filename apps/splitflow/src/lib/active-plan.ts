import { and, eq, gt } from "drizzle-orm";
import type { Db } from "@/db/client";
import { paymentIntents } from "@/db/schema";

/** Whether the payer made another plan in the same group later. Only the newest may be paid: each would settle the same debt. */
export async function hasNewerPlan(db: Db, plan: { groupId: string; payerId: string; createdAt: Date }): Promise<boolean> {
  const [newer] = await db
    .select({ id: paymentIntents.id })
    .from(paymentIntents)
    .where(and(eq(paymentIntents.groupId, plan.groupId), eq(paymentIntents.payerId, plan.payerId), gt(paymentIntents.createdAt, plan.createdAt)))
    .limit(1);
  return newer !== undefined;
}
