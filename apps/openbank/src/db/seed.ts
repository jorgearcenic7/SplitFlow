import type { Db } from "./client";
import { accounts } from "./schema";

/** Synthetic demo accounts for the Rome trip scenario. No real people or money. */
export const DEMO_PAYER_ID = "acc_mario";
export const DEMO_PAYEE_ID = "acc_jorge";

/** Inserts the demo accounts once. Existing rows, and their balances, are left alone. */
export async function seed(db: Db): Promise<void> {
  await db
    .insert(accounts)
    .values([
      { id: DEMO_PAYER_ID, holder: "Mario (demo)", splitflowMemberId: "mario", balanceCents: 8000 },
      { id: DEMO_PAYEE_ID, holder: "Jorge (demo)", splitflowMemberId: "jorge", balanceCents: 25000 },
    ])
    .onConflictDoNothing();
}
