import { describe, expect, it } from "vitest";
import { splitByAmounts, splitByItems, splitByPercentages, splitEqually } from "./split";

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

describe("splitByItems", () => {
  const members = ["jorge", "gonzalo", "mario"];

  it("splits each line among its members and adds them up per member", () => {
    const shares = splitByItems(members, [
      { cents: 750, memberIds: members },
      { cents: 2200, memberIds: ["jorge", "gonzalo"] },
      { cents: 1400, memberIds: ["mario"] },
    ]);
    expect(shares).toEqual([
      { memberId: "jorge", cents: 1350 },
      { memberId: "gonzalo", cents: 1350 },
      { memberId: "mario", cents: 1650 },
    ]);
    expect(total(shares)).toBe(4350);
  });

  it("gives leftover cents by member order, whatever order the line lists them in", () => {
    const a = splitByItems(members, [{ cents: 100, memberIds: ["mario", "jorge", "gonzalo"] }]);
    const b = splitByItems(members, [{ cents: 100, memberIds: ["gonzalo", "mario", "jorge"] }]);
    expect(a).toEqual(b);
    expect(a.map((s) => s.cents)).toEqual([34, 33, 33]);
  });

  it("gives zero to members on no line", () => {
    expect(splitByItems(members, [{ cents: 500, memberIds: ["jorge"] }]).map((s) => s.cents)).toEqual([500, 0, 0]);
  });

  it("rejects no lines, a line nobody shares and a stranger", () => {
    expect(() => splitByItems(members, [])).toThrow();
    expect(() => splitByItems(members, [{ cents: 100, memberIds: [] }])).toThrow(/at least one member/);
    expect(() => splitByItems(members, [{ cents: 100, memberIds: ["eve"] }])).toThrow(/not a member/);
  });
});
