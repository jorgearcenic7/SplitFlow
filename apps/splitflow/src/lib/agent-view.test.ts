import { describe, expect, it } from "vitest";
import { agentState, groupReport } from "./agent-view";
import { DEMO_GROUPS } from "./groups";
import type { PaymentPlan } from "./settlement";

describe("what the agent reads", () => {
  it("says what the visitor owes or is owed in each group", () => {
    const you = (member: string) => agentState(DEMO_GROUPS, member, null).groups.map((g) => g.you);
    expect(you("mario")).toEqual(["owes €120.00", "not a member"]);
    expect(you("jorge")).toEqual(["is owed €120.00", "owes €23.21"]);
    expect(you("gonzalo")).toEqual(["settled", "is owed €23.21"]);
  });

  it("says whether the plan has expired, as the model has no clock", () => {
    const plan = { expiresAt: "2026-12-27T12:05:00Z" } as PaymentPlan;
    const at = (time: string) => agentState(DEMO_GROUPS, "mario", plan, Date.parse(time)).plan?.expired;
    expect(at("2026-12-27T12:04:59Z")).toBe(false);
    expect(at("2026-12-27T12:05:00Z")).toBe(true);
  });

  it("gives the plan's expiry in local time only", () => {
    const plan = { expiresAt: new Date(2026, 11, 27, 16, 31).toISOString() } as PaymentPlan;
    expect(agentState(DEMO_GROUPS, "mario", plan, 0).plan).toEqual({ validUntil: "16:31", expired: false });
  });

  it("explains a debt with figures the model only has to copy", () => {
    const rome = { ...DEMO_GROUPS[0]!, payments: [{ fromId: "mario", toId: "jorge", cents: 5000 }] };
    expect(groupReport([rome], "mario", "rome")).toMatchObject({
      ok: true,
      total: "€720.00",
      members: [
        { name: "Jorge", isVisitor: false, paid: "€360.00", received: "€50.00", share: "€240.00", position: "is owed €70.00" },
        { name: "Gonzalo", paid: "€240.00", received: "€0.00", share: "€240.00", position: "settled" },
        { name: "Mario", isVisitor: true, paid: "€170.00", received: "€0.00", share: "€240.00", position: "owes €70.00" },
      ],
      payments: [{ from: "Mario", to: "Jorge", amount: "€50.00" }],
      toSettle: [{ from: "Mario", to: "Jorge", amount: "€70.00" }],
    });
  });

  it("refuses a group that does not exist", () => {
    expect(groupReport(DEMO_GROUPS, "mario", "paris")).toEqual({ ok: false, reason: 'There is no group "paris".' });
  });
});
