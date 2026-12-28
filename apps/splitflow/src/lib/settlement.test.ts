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
  it("pays what the bank says can be paid (demo: 50 of 120, keeping 30)", () => {
    const plan = planPayment(DEMO_GROUPS, "mario", { groupId: "rome", payableCents: 5000, reserveCents: 3000 });
    expect(plan).toMatchObject({
      ok: true,
      paymentCents: 5000,
      remainingCents: 7000,
      payToId: "jorge",
    });
  });

  it("never pays more than the debt", () => {
    const plan = planPayment(DEMO_GROUPS, "mario", { groupId: "rome", payableCents: 47000, reserveCents: 3000 });
    expect(plan).toMatchObject({ ok: true, paymentCents: 12000, remainingCents: 0 });
  });

  it("refuses when the bank says nothing can be paid", () => {
    const plan = planPayment(DEMO_GROUPS, "mario", { groupId: "rome", payableCents: 0, reserveCents: 3000 });
    expect(plan.ok).toBe(false);
  });

  it("refuses a group where the member owes nothing", () => {
    expect(planPayment(DEMO_GROUPS, "jorge", { groupId: "rome", payableCents: 8000, reserveCents: 0 }).ok).toBe(false);
  });

  it("rejects amounts that are not integer cents", () => {
    expect(() => planPayment(DEMO_GROUPS, "mario", { groupId: "rome", payableCents: 80.5, reserveCents: 0 })).toThrow();
  });
});

it("plans nothing for a member whose account does not pay in the demo", () => {
  const plan = planPayment(DEMO_GROUPS, "jorge", { groupId: "flat", payableCents: 2321, reserveCents: 0 });
  expect(plan).toMatchObject({ ok: false, reason: expect.stringContaining("Only Mario's") });
});
