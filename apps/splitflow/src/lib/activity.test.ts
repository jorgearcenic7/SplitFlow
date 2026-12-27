import { beforeEach, describe, expect, it } from "vitest";
import type { Db } from "@/db/client";
import { ensureSession } from "@/db/seed";
import { emptyTestDb } from "@/db/test-db";
import { consentEvent, listActivity, recordActivity, recordReconcile, sessionOfIntent, toolEvent } from "./activity";
import { createPaymentIntent } from "./intents";
import { reconcileIntent } from "./reconcile";

const SESSION = "00000000-0000-4000-8000-000000000001";
const OTHER_SESSION = "00000000-0000-4000-8000-000000000002";

describe("agent activity", () => {
  let db: Db;

  beforeEach(async () => {
    db = await emptyTestDb();
    await ensureSession(db, SESSION);
    await ensureSession(db, OTHER_SESSION);
  });

  it("says who authorized each tool call", () => {
    expect(toolEvent("website_get_my_debts", "done")!).toMatchObject({ effect: "read", authorizedBy: "Not needed: read only" });
    expect(toolEvent("website_plan_payment", "succeeded")).toMatchObject({ effect: "irreversible", authorizedBy: "You, on this page" });
    expect(toolEvent("website_plan_payment", "cancelled")).toMatchObject({ authorizedBy: "Not authorized" });
    expect(toolEvent("website_authorize_transfer", "succeeded")).toMatchObject({ authorizedBy: "You, in Tessel Bank's window" });
    expect(toolEvent("unknown_tool", "done")).toBeNull();
    expect(consentEvent("bank.example", false)).toMatchObject({ actor: "person", outcome: "Declined" });
  });

  it("keeps each visitor's timeline separate and in order", async () => {
    await recordActivity(db, SESSION, toolEvent("website_get_my_debts", "done")!);
    await recordActivity(db, SESSION, consentEvent("bank.example", true));
    await recordActivity(db, OTHER_SESSION, toolEvent("website_get_demo_balance", "done")!);

    expect((await listActivity(db, SESSION)).map((e) => e.actor)).toEqual(["agent", "person"]);
    expect(await listActivity(db, OTHER_SESSION)).toHaveLength(1);
  });

  it("records the bank's transfer and the reconciliation once per intent", async () => {
    const plan = await createPaymentIntent(db, SESSION, "mario", { groupId: "rome", bankBalanceCents: 8000, reserveCents: 3000 });
    if (!plan.ok) throw new Error(plan.reason);
    expect(await sessionOfIntent(db, plan.intentId)).toBe(SESSION);

    const paid = async (id: string) => ({
      ok: true as const,
      transfer: { id: `tr_${id}`, intentId: id, amountCents: 5000, fromMemberId: "mario", toMemberId: "jorge" },
    });
    await reconcileIntent(db, SESSION, plan.intentId, paid);
    await recordReconcile(db, SESSION, plan.intentId, "paid");
    await recordReconcile(db, SESSION, plan.intentId, "paid");

    const timeline = await listActivity(db, SESSION);
    expect(timeline.map((e) => [e.actor, e.ref])).toEqual([
      ["bank", `tr_${plan.intentId}`],
      ["code", plan.intentId],
    ]);
  });
});
