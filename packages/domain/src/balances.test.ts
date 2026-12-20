import { describe, expect, it } from "vitest";
import { computeBalances, payableNow, suggestTransfers, type Expense } from "./balances";
import { splitEqually } from "./split";

const members = ["jorge", "gonzalo", "mario"];
const romeTrip: Expense[] = [
  { payerId: "jorge", amountCents: 36000, shares: splitEqually(36000, members) },
  { payerId: "gonzalo", amountCents: 24000, shares: splitEqually(24000, members) },
  { payerId: "mario", amountCents: 12000, shares: splitEqually(12000, members) },
];

describe("computeBalances", () => {
  it("counts a settled payment: Mario pays Jorge 50 of 120", () => {
    const balances = computeBalances(members, romeTrip, [{ fromId: "mario", toId: "jorge", cents: 5000 }]);
    expect(balances.get("mario")).toBe(-7000);
    expect(balances.get("jorge")).toBe(7000);
    expect(suggestTransfers(balances)).toEqual([{ fromId: "mario", toId: "jorge", cents: 7000 }]);
  });

  it("refuses a payment in fractional cents", () => {
    expect(() => computeBalances(members, romeTrip, [{ fromId: "mario", toId: "jorge", cents: 0.5 }])).toThrow();
  });

  it("matches the Rome demo: +120, 0, -120", () => {
    expect(Object.fromEntries(computeBalances(members, romeTrip))).toEqual({
      jorge: 12000,
      gonzalo: 0,
      mario: -12000,
    });
  });

  it("always sums to zero", () => {
    const expenses: Expense[] = [{ payerId: "mario", amountCents: 100, shares: splitEqually(100, members) }];
    const sum = [...computeBalances(members, expenses).values()].reduce((a, b) => a + b, 0);
    expect(sum).toBe(0);
  });

  it("rejects unknown members and shares that do not add up", () => {
    expect(() =>
      computeBalances(members, [{ payerId: "eve", amountCents: 100, shares: splitEqually(100, members) }]),
    ).toThrow("Unknown member");
    expect(() =>
      computeBalances(members, [{ payerId: "mario", amountCents: 100, shares: [{ memberId: "mario", cents: 99 }] }]),
    ).toThrow();
  });
});

describe("suggestTransfers", () => {
  it("settles the Rome demo with one transfer", () => {
    expect(suggestTransfers(computeBalances(members, romeTrip))).toEqual([
      { fromId: "mario", toId: "jorge", cents: 12000 },
    ]);
  });

  it("settles every balance", () => {
    const balances = new Map([
      ["a", 5000],
      ["b", 3000],
      ["c", -6000],
      ["d", -2000],
    ]);
    expect(suggestTransfers(balances)).toEqual([
      { fromId: "c", toId: "a", cents: 5000 },
      { fromId: "d", toId: "b", cents: 2000 },
      { fromId: "c", toId: "b", cents: 1000 },
    ]);
  });
});

describe("payableNow", () => {
  it("pays 50 of 120 when the balance is 80 and the reserve 30", () => {
    expect(payableNow(12000, 8000, 3000)).toBe(5000);
  });

  it("never goes below zero or above the debt", () => {
    expect(payableNow(12000, 2000, 3000)).toBe(0);
    expect(payableNow(12000, 50000, 3000)).toBe(12000);
  });
});
