import { describe, expect, it } from "vitest";
import { DEMO_RECEIPTS, findReceipt, matchConfidence } from "./receipts";

const trattoria = findReceipt("rcp_rome-trattoria")!;

describe("demo receipts", () => {
  it("have unique ids and line ids, and totals that add up in cents", () => {
    expect(new Set(DEMO_RECEIPTS.map((r) => r.receiptId)).size).toBe(DEMO_RECEIPTS.length);
    for (const r of DEMO_RECEIPTS) {
      expect(new Set(r.lines.map((l) => l.lineId)).size).toBe(r.lines.length);
      expect(r.totalCents).toBe(r.lines.reduce((sum, l) => sum + l.lineTotalCents, 0));
      expect(r.payment.amountCents).toBe(r.totalCents);
    }
    expect(trattoria.totalCents).toBe(9750);
  });
});

describe("matchConfidence", () => {
  it("is high when the reference and the amount match", () => {
    expect(matchConfidence(trattoria, { bankTxRef: "obk_card_7f3a21", amountCents: 9750 })).toBe("high");
  });

  it("is medium when only one of them matches", () => {
    expect(matchConfidence(trattoria, { bankTxRef: "obk_card_other", amountCents: 9750 })).toBe("medium");
    expect(matchConfidence(trattoria, { bankTxRef: "obk_card_7f3a21", amountCents: 9700 })).toBe("medium");
  });

  it("is no match when neither matches", () => {
    expect(matchConfidence(trattoria, { bankTxRef: "obk_card_other", amountCents: 100 })).toBeNull();
  });
});
