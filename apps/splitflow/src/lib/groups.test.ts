import { describe, expect, it } from "vitest";
import { DEMO_GROUPS, memberTotals } from "./groups";

describe("memberTotals", () => {
  it("keeps what Jorge is owed in Rome apart from what he owes in the flat", () => {
    expect(memberTotals(DEMO_GROUPS, "jorge")).toEqual({ owedCents: 12000, oweCents: 2321 });
  });

  it("is zero for a member with nothing pending", () => {
    expect(memberTotals(DEMO_GROUPS.filter((g) => g.id === "rome"), "gonzalo")).toEqual({ owedCents: 0, oweCents: 0 });
  });
});
