import { describe, expect, it } from "vitest";
import { splitByAmounts, splitByPercentages, splitEqually } from "./split";

const total = (shares: { cents: number }[]) => shares.reduce((sum, s) => sum + s.cents, 0);

describe("splitEqually", () => {
  it("splits evenly when possible", () => {
    expect(splitEqually(72000, ["jorge", "gonzalo", "mario"]).map((s) => s.cents)).toEqual([24000, 24000, 24000]);
  });

  it("gives leftover cents to the first members, deterministically", () => {
    const shares = splitEqually(100, ["a", "b", "c"]);
    expect(shares.map((s) => s.cents)).toEqual([34, 33, 33]);
    expect(total(shares)).toBe(100);
  });

  it("rejects an empty member list", () => {
    expect(() => splitEqually(100, [])).toThrow();
  });
});

describe("splitByPercentages", () => {
  it("splits by basis points and keeps the total", () => {
    const shares = splitByPercentages(1001, [
      { memberId: "a", bp: 5000 },
      { memberId: "b", bp: 2500 },
      { memberId: "c", bp: 2500 },
    ]);
    expect(shares.map((s) => s.cents)).toEqual([501, 250, 250]);
  });

  it("gives leftover cents to the largest remainders", () => {
    const shares = splitByPercentages(100, [
      { memberId: "a", bp: 3333 },
      { memberId: "b", bp: 3333 },
      { memberId: "c", bp: 3334 },
    ]);
    expect(shares.map((s) => s.cents)).toEqual([33, 33, 34]);
  });

  it("rejects percentages that do not add up to 100%", () => {
    expect(() => splitByPercentages(100, [{ memberId: "a", bp: 9000 }])).toThrow("100%");
  });
});

describe("splitByAmounts", () => {
  it("accepts shares that add up to the amount", () => {
    const shares = [
      { memberId: "a", cents: 700 },
      { memberId: "b", cents: 300 },
    ];
    expect(splitByAmounts(1000, shares)).toEqual(shares);
  });

  it("rejects shares that do not add up", () => {
    expect(() => splitByAmounts(1000, [{ memberId: "a", cents: 999 }])).toThrow();
  });
});
