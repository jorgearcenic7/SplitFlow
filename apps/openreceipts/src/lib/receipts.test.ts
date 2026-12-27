import { describe, expect, it } from "vitest";
import { DEMO_RECEIPTS, findReceipt, matchConfidence } from "./receipts";

const supermarket = findReceipt("rcp_rome-supermarket")!;
// OpenBank's seeded card payment for the supermarket.
const payment = { id: "tx_1", amountCents: 1800, bookedAt: new Date("2026-12-05T18:45:00Z") };

describe("demo receipts", () => {
  it("have unique ids and line ids, and totals that add up in cents", () => {
    expect(new Set(DEMO_RECEIPTS.map((r) => r.receiptId)).size).toBe(DEMO_RECEIPTS.length);
    for (const r of DEMO_RECEIPTS) {
      expect(new Set(r.lines.map((l) => l.lineId)).size).toBe(r.lines.length);
      expect(r.totalCents).toBe(r.lines.reduce((sum, l) => sum + l.lineTotalCents, 0));
    }
    expect(findReceipt("rcp_rome-trattoria")?.totalCents).toBe(9750);
    expect(findReceipt("rcp_rome-taxi")?.totalCents).toBe(5400);
    expect(supermarket.totalCents).toBe(1800);
  });
});

describe("matchConfidence", () => {
  it("is high for the same amount on the same day in Rome", () => {
    expect(matchConfidence(supermarket, payment)).toBe("high");
  });

  it("is medium for the same amount on another day", () => {
    expect(matchConfidence(supermarket, { ...payment, bookedAt: new Date("2026-12-06T09:00:00Z") })).toBe("medium");
  });

  it("is no match for another amount", () => {
    expect(matchConfidence(supermarket, { ...payment, amountCents: 1700 })).toBeNull();
  });
});
