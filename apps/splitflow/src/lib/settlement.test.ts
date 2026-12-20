import { describe, expect, it } from "vitest";
import { DEMO_GROUPS } from "./groups";
import { debtsOf, planPayment } from "./settlement";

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
      reference: "splitflow-rome-mario",
      bankRequest: "Pay 5000 cents, keep a reserve of 3000 cents, reference splitflow-rome-mario.",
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
