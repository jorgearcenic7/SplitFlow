import { describe, expect, it } from "vitest";
import { DEMO_GROUPS } from "./groups";
import { debtsOf, planPayment, scheduleRemaining, type PaymentPlan } from "./settlement";

describe("debtsOf", () => {
  it("lists what Mario owes in the Rome trip", () => {
    expect(debtsOf(DEMO_GROUPS, "mario")).toEqual([
      expect.objectContaining({ groupId: "rome", payToId: "jorge", debtCents: 12000 }),
    ]);
  });

  it("is empty for a member who owes nothing", () => {
    expect(debtsOf(DEMO_GROUPS, "jorge").filter((d) => d.groupId === "rome")).toEqual([]);
  });
});

describe("planPayment", () => {
  it("pays only what keeps the reserve (demo: 120 owed, 80 balance, 30 reserve)", () => {
    const plan = planPayment(DEMO_GROUPS, "mario", { groupId: "rome", bankBalanceCents: 8000, reserveCents: 3000 });
    expect(plan).toMatchObject({
      ok: true,
      paymentCents: 5000,
      remainingCents: 7000,
      payToId: "jorge",
    });
  });

  it("pays the whole debt when the balance allows it", () => {
    const plan = planPayment(DEMO_GROUPS, "mario", { groupId: "rome", bankBalanceCents: 50000, reserveCents: 3000 });
    expect(plan).toMatchObject({ ok: true, paymentCents: 12000, remainingCents: 0 });
  });

  it("refuses when nothing is above the reserve", () => {
    const plan = planPayment(DEMO_GROUPS, "mario", { groupId: "rome", bankBalanceCents: 3000, reserveCents: 3000 });
    expect(plan.ok).toBe(false);
  });

  it("refuses a group where the member owes nothing", () => {
    expect(planPayment(DEMO_GROUPS, "jorge", { groupId: "rome", bankBalanceCents: 8000, reserveCents: 0 }).ok).toBe(false);
  });

  it("rejects amounts that are not integer cents", () => {
    expect(() => planPayment(DEMO_GROUPS, "mario", { groupId: "rome", bankBalanceCents: 80.5, reserveCents: 0 })).toThrow();
  });
});

describe("scheduleRemaining", () => {
  const args = { groupId: "rome", instalments: 2, intervalDays: 30, firstDate: "2027-01-15" };

  it("schedules what is left after today's plan (demo: 70 of 120)", () => {
    const quote = planPayment(DEMO_GROUPS, "mario", { groupId: "rome", bankBalanceCents: 8000, reserveCents: 3000 });
    if (!quote.ok) throw new Error(quote.reason);
    const plan: PaymentPlan = { ...quote, intentId: "pi_demo", expiresAt: "", bankRequest: "" };
    expect(scheduleRemaining(DEMO_GROUPS, "mario", plan, args)).toMatchObject({
      ok: true,
      totalCents: 7000,
      instalments: [
        { dueDate: "2027-01-15", cents: 3500 },
        { dueDate: "2027-02-14", cents: 3500 },
      ],
    });
  });

  it("schedules the whole debt without a plan, and refuses where nothing is owed or the input is bad", () => {
    expect(scheduleRemaining(DEMO_GROUPS, "mario", null, args)).toMatchObject({ ok: true, totalCents: 12000 });
    expect(scheduleRemaining(DEMO_GROUPS, "jorge", null, args)).toMatchObject({ ok: false });
    expect(scheduleRemaining(DEMO_GROUPS, "mario", null, { ...args, instalments: 20 })).toMatchObject({ ok: false });
  });
});
