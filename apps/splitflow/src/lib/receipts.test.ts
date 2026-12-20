import { describe, expect, it } from "vitest";
import { DEMO_GROUPS } from "./groups";
import { draftReceipt, draftToExpense, type Receipt } from "./receipts";

const rome = DEMO_GROUPS[0]!;
const receipt: Receipt = {
  receiptId: "rcp_rome-trattoria",
  merchant: "Trattoria Sole (demo)",
  totalCents: 4350,
  lines: [
    { lineId: "l1", description: "Cover charge", cents: 750 },
    { lineId: "l4", description: "House red wine, bottle", cents: 2200 },
    { lineId: "l3", description: "Carbonara", cents: 1400 },
  ],
};

describe("draftReceipt", () => {
  it("shares unassigned lines with everyone and adds up to the receipt total", () => {
    const result = draftReceipt(rome, receipt, "mario", [
      { lineId: "l4", memberIds: ["jorge", "gonzalo"] },
      { lineId: "l3", memberIds: ["mario"] },
    ]);
    if (!result.ok) throw new Error(result.reason);
    const expense = draftToExpense(rome, result.draft);
    expect(expense).toMatchObject({ payerId: "mario", amountCents: 4350 });
    expect(expense.shares.map((s) => s.cents)).toEqual([1350, 1350, 1650]);
  });

  it("refuses an unknown line, a stranger and a payer outside the group", () => {
    expect(draftReceipt(rome, receipt, "mario", [{ lineId: "l9", memberIds: ["mario"] }])).toMatchObject({ ok: false });
    expect(draftReceipt(rome, receipt, "mario", [{ lineId: "l1", memberIds: ["eve"] }])).toMatchObject({ ok: false });
    expect(draftReceipt(rome, receipt, "eve")).toMatchObject({ ok: false });
  });
});
