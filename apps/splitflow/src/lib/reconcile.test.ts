import { beforeEach, describe, expect, it } from "vitest";
import type { Db } from "@/db/client";
import { paymentIntents } from "@/db/schema";
import { ensureSession } from "@/db/seed";
import { emptyTestDb } from "@/db/test-db";
import { createPaymentIntent, getPaymentIntent } from "./intents";
import type { TransferLookup } from "./openbank";
import { reconcileIntent, reconcilePending } from "./reconcile";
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

  describe("reconcilePending", () => {
    const unpaid = async (): Promise<TransferLookup> => ({ ok: false, code: "NOT_PAID" });

    it("finds a payment nobody verified, so the same debt is not planned twice", async () => {
      const { groups, complete } = await reconcilePending(db, SESSION, paidBy());

      expect(complete).toBe(true);
      expect(groups.map((g) => [g.id, g.payments])).toEqual([["rome", [{ fromId: "mario", toId: "jorge", cents: 5000 }]]]);
      expect(debtsOf(groups, "mario")).toEqual([expect.objectContaining({ debtCents: 7000 })]);
      expect(await getPaymentIntent(db, intentId)).toMatchObject({ outdated: true });
    });

    it("asks the bank only about intents of this visitor that are not settled yet", async () => {
      await reconcilePending(db, SESSION, paidBy());
      const asked: string[] = [];
      const lookup = async (id: string) => (asked.push(id), unpaid());

      expect(await reconcilePending(db, SESSION, lookup)).toEqual({ groups: [], complete: true });
      expect(await reconcilePending(db, OTHER_SESSION, lookup)).toEqual({ groups: [], complete: true });
      expect(asked).toEqual([]);
    });

    it("says so when the bank cannot be asked", async () => {
      expect(await reconcilePending(db, SESSION, async () => ({ ok: false, code: "UNAVAILABLE" }))).toEqual({ groups: [], complete: false });
    });
  });

  it("leaves only the newest plan payable, so two open bank windows cannot both pay the debt", async () => {
    const [first] = await db.select().from(paymentIntents);
    await db.insert(paymentIntents).values({ ...first!, id: "pi_newer", createdAt: new Date(first!.createdAt.getTime() + 1) });

    expect(await getPaymentIntent(db, intentId)).toMatchObject({ outdated: true });
    expect(await getPaymentIntent(db, "pi_newer")).toMatchObject({ outdated: false });
  });
});
