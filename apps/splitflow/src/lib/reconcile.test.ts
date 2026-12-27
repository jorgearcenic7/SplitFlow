import { beforeEach, describe, expect, it } from "vitest";
import type { Db } from "@/db/client";
import { ensureSession } from "@/db/seed";
import { emptyTestDb } from "@/db/test-db";
import { createPaymentIntent } from "./intents";
import type { TransferLookup } from "./openbank";
import { reconcileIntent } from "./reconcile";
import { debtsOf } from "./settlement";

const SESSION = "00000000-0000-4000-8000-000000000001";
const OTHER_SESSION = "00000000-0000-4000-8000-000000000002";

describe("reconcileIntent", () => {
  let db: Db;
  let intentId: string;
  const paidBy = (change: Partial<{ amountCents: number; fromMemberId: string; toMemberId: string }> = {}) =>
    async (id: string): Promise<TransferLookup> => ({
      ok: true,
      transfer: { id: `tr_${id}`, intentId: id, amountCents: 5000, fromMemberId: "mario", toMemberId: "jorge", ...change },
    });

  beforeEach(async () => {
    db = await emptyTestDb();
    await ensureSession(db, SESSION);
    const plan = await createPaymentIntent(db, SESSION, "mario", { groupId: "rome", bankBalanceCents: 8000, reserveCents: 3000 });
    if (!plan.ok) throw new Error(plan.reason);
    intentId = plan.intentId;
  });

  it("records the demo payment once the bank confirms it: 120 owed becomes 70", async () => {
    const result = await reconcileIntent(db, SESSION, intentId, paidBy());
    if (result.status !== "paid") throw new Error(result.status);

    expect(result.group.payments).toEqual([{ fromId: "mario", toId: "jorge", cents: 5000 }]);
    expect(result.group.version).toBe(1);
    expect(debtsOf([result.group], "mario")).toEqual([expect.objectContaining({ payToId: "jorge", debtCents: 7000 })]);
  });

  it("applies a payment only once", async () => {
    await reconcileIntent(db, SESSION, intentId, paidBy());
    const again = await reconcileIntent(db, SESSION, intentId, paidBy());

    expect(again.status === "paid" && again.group.payments).toHaveLength(1);
    expect(again.status === "paid" && again.group.version).toBe(1);
  });

  it("records nothing while the bank has no transfer", async () => {
    expect(await reconcileIntent(db, SESSION, intentId, async () => ({ ok: false, code: "NOT_PAID" }))).toEqual({ status: "unpaid" });
    expect(await reconcileIntent(db, SESSION, intentId, async () => ({ ok: false, code: "UNAVAILABLE" }))).toMatchObject({ status: "unknown" });
  });

  it.each([
    ["another amount", { amountCents: 4999 }],
    ["another payer", { fromMemberId: "gonzalo" }],
    ["another payee", { toMemberId: "gonzalo" }],
  ])("refuses a bank transfer with %s", async (_name, change) => {
    expect(await reconcileIntent(db, SESSION, intentId, paidBy(change))).toMatchObject({ status: "unknown" });
    expect(await reconcileIntent(db, SESSION, intentId, async () => ({ ok: false, code: "NOT_PAID" }))).toEqual({ status: "unpaid" });
  });

  it("does not let another visitor reconcile this intent", async () => {
    expect(await reconcileIntent(db, OTHER_SESSION, intentId, paidBy())).toEqual({ status: "not_found" });
  });
});
