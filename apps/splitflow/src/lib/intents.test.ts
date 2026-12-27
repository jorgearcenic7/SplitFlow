import { beforeAll, describe, expect, it } from "vitest";
import type { Db } from "@/db/client";
import { ensureSession } from "@/db/seed";
import { emptyTestDb } from "@/db/test-db";
import { addExpense, getGroup, listGroups } from "./group-repository";
import { createPaymentIntent, getPaymentIntent, INTENT_TTL_MS } from "./intents";

const SESSION = "00000000-0000-4000-8000-000000000001";
const OTHER_SESSION = "00000000-0000-4000-8000-000000000002";

describe("group repository", () => {
  let db: Db;
  beforeAll(async () => {
    db = await emptyTestDb();
    await ensureSession(db, SESSION);
  });

  it("seeds the Rome trip once per session", async () => {
    await ensureSession(db, SESSION);
    const rome = await getGroup(db, SESSION, "rome");
    expect(rome?.id).toBe("rome");
    expect(rome?.members.map((m) => m.id)).toEqual(["jorge", "gonzalo", "mario"]);
    expect(rome?.expenses.map((e) => e.amountCents)).toEqual([36000, 24000, 12000]);
    expect((await listGroups(db, SESSION)).map((g) => g.id)).toEqual(["flat", "rome"]);
  });

  it("knows no groups for a session that was never seeded", async () => {
    expect(await listGroups(db, OTHER_SESSION)).toEqual([]);
  });

  it("saves a valid expense and bumps the group version", async () => {
    const result = await addExpense(db, SESSION, "flat", {
      description: "Cleaning",
      date: "2026-12-20",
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

  it("keeps one visitor's expenses out of another visitor's groups", async () => {
    await ensureSession(db, OTHER_SESSION);
    const flat = await getGroup(db, OTHER_SESSION, "flat");
    expect(flat).toMatchObject({ version: 0 });
    expect(flat?.expenses.map((e) => e.description)).not.toContain("Cleaning");
  });

  it.each([
    ["shares that do not add up", { shares: [{ memberId: "jorge", cents: 500 }] }],
    ["a payer outside the group", { payerId: "mario" }],
    ["a share for someone outside the group", { shares: [{ memberId: "mario", cents: 1000 }] }],
    ["a fractional amount", { amountCents: 10.5, shares: [{ memberId: "jorge", cents: 10.5 }] }],
  ])("refuses %s", async (_name, change) => {
    const expense = { description: "Bad", date: "2026-12-20", payerId: "jorge", amountCents: 1000, shares: [{ memberId: "jorge", cents: 1000 }], ...change };
    expect(await addExpense(db, SESSION, "flat", expense)).toMatchObject({ ok: false, code: "RULE_BROKEN" });
  });
});

describe("createPaymentIntent", () => {
  let db: Db;
  beforeAll(async () => {
    db = await emptyTestDb();
    await ensureSession(db, SESSION);
  });

  it("saves the demo plan as an intent: 120 owed, 50 payable, 30 reserve", async () => {
    const plan = await createPaymentIntent(db, SESSION, "mario", { groupId: "rome", payableCents: 5000, reserveCents: 3000 });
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
    const plan = await createPaymentIntent(db, SESSION, "mario", { groupId: "rome", payableCents: 0, reserveCents: 3000 });
    expect(plan.ok).toBe(false);
  });

  it("refuses a group from another visitor's session", async () => {
    expect(await createPaymentIntent(db, OTHER_SESSION, "mario", { groupId: "rome", payableCents: 8000, reserveCents: 0 })).toMatchObject({ ok: false });
  });

  it("refuses an unknown group", async () => {
    expect(await createPaymentIntent(db, SESSION, "mario", { groupId: "nope", payableCents: 8000, reserveCents: 0 })).toMatchObject({ ok: false });
  });

  it("finds no intent for an unknown id", async () => {
    expect(await getPaymentIntent(db, "pi_unknown")).toBeNull();
  });
});
