import { beforeAll, describe, expect, it } from "vitest";
import { createLocalDb, type Db } from "@/db/client";
import { seed } from "@/db/seed";
import { addExpense, getGroup } from "./group-repository";
import { createPaymentIntent, getPaymentIntent, INTENT_TTL_MS } from "./intents";

describe("group repository", () => {
  let db: Db;
  beforeAll(async () => {
    db = await createLocalDb();
  });

  it("seeds the Rome trip once", async () => {
    await seed(db);
    const rome = await getGroup(db, "rome");
    expect(rome?.members.map((m) => m.id)).toEqual(["jorge", "gonzalo", "mario"]);
    expect(rome?.expenses.map((e) => e.amountCents)).toEqual([36000, 24000, 12000]);
  });

  it("saves a valid expense and bumps the group version", async () => {
    const result = await addExpense(db, "flat", {
      description: "Cleaning",
      payerId: "jorge",
      amountCents: 1001,
      shares: [
        { memberId: "jorge", cents: 501 },
        { memberId: "gonzalo", cents: 500 },
      ],
    });
    expect(result).toMatchObject({ ok: true, group: { version: 1 } });
    expect(result.ok && result.group.expenses.at(-1)).toMatchObject({ description: "Cleaning", amountCents: 1001 });
  });

  it.each([
    ["shares that do not add up", { shares: [{ memberId: "jorge", cents: 500 }] }],
    ["a payer outside the group", { payerId: "mario" }],
    ["a share for someone outside the group", { shares: [{ memberId: "mario", cents: 1000 }] }],
    ["a fractional amount", { amountCents: 10.5, shares: [{ memberId: "jorge", cents: 10.5 }] }],
  ])("refuses %s", async (_name, change) => {
    const expense = { description: "Bad", payerId: "jorge", amountCents: 1000, shares: [{ memberId: "jorge", cents: 1000 }], ...change };
    expect(await addExpense(db, "flat", expense)).toMatchObject({ ok: false, code: "RULE_BROKEN" });
  });
});

describe("createPaymentIntent", () => {
  let db: Db;
  beforeAll(async () => {
    db = await createLocalDb();
  });

  it("saves the demo plan as an intent: 120 owed, 80 balance, 30 reserve pays 50", async () => {
    const plan = await createPaymentIntent(db, "mario", { groupId: "rome", bankBalanceCents: 8000, reserveCents: 3000 });
    if (!plan.ok) throw new Error(plan.reason);

    expect(plan).toMatchObject({ paymentCents: 5000, remainingCents: 7000, bankRequest: `Pay SplitFlow payment intent ${plan.intentId}.` });
    const intent = await getPaymentIntent(db, plan.intentId);
    expect(intent).toMatchObject({
      payerId: "mario",
      payeeId: "jorge",
      debtCents: 12000,
      amountCents: 5000,
      reserveCents: 3000,
      currency: "EUR",
      groupVersion: 0,
    });
    expect(intent!.expiresAt.getTime() - intent!.createdAt.getTime()).toBe(INTENT_TTL_MS);
  });

  it("saves nothing when nothing can be paid", async () => {
    const plan = await createPaymentIntent(db, "mario", { groupId: "rome", bankBalanceCents: 3000, reserveCents: 3000 });
    expect(plan.ok).toBe(false);
  });

  it("refuses an unknown group", async () => {
    expect(await createPaymentIntent(db, "mario", { groupId: "nope", bankBalanceCents: 8000, reserveCents: 0 })).toMatchObject({ ok: false });
  });

  it("finds no intent for an unknown id", async () => {
    expect(await getPaymentIntent(db, "pi_unknown")).toBeNull();
  });
});
