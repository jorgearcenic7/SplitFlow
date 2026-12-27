import { describe, expect, it } from "vitest";
import { DEMO_GROUPS, groupBalances, memberPaid, memberShare, memberTotals } from "./groups";

describe("memberTotals", () => {
  it("keeps what Jorge is owed in Rome apart from what he owes in the flat", () => {
    expect(memberTotals(DEMO_GROUPS, "jorge")).toEqual({ owedCents: 12000, oweCents: 2321 });
  });

  it("is zero for a member with nothing pending", () => {
    expect(memberTotals(DEMO_GROUPS.filter((g) => g.id === "rome"), "gonzalo")).toEqual({ owedCents: 0, oweCents: 0 });
  });
});

describe("memberShare and memberPaid", () => {
  it("explain Mario's balance, before and after a confirmed payment", () => {
    const rome = DEMO_GROUPS.find((g) => g.id === "rome")!;
    expect([memberPaid(rome, "mario"), memberShare(rome, "mario")]).toEqual([12000, 24000]);

    const settled = { ...rome, payments: [{ fromId: "mario", toId: "jorge", cents: 5000 }] };
    expect(memberPaid(settled, "mario") - memberShare(settled, "mario")).toBe(groupBalances(settled).get("mario"));
  });
});
