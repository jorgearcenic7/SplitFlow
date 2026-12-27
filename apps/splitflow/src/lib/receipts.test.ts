import { afterEach, describe, expect, it, vi } from "vitest";
import { DEMO_GROUPS } from "./groups";
import { draftReceipt, draftToExpense, fetchReceipt, type Receipt } from "./receipts";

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

  it("refuses a receipt the group already has, so it does not count twice", () => {
    const first = draftReceipt(rome, receipt, "mario");
    if (!first.ok) throw new Error(first.reason);
    const withReceipt = { ...rome, expenses: [...rome.expenses, { id: "exp_1", ...draftToExpense(rome, first.draft) }] };

    expect(draftReceipt(withReceipt, receipt, "mario")).toEqual({ ok: false, reason: "Receipt rcp_rome-trattoria is already an expense in Trip to Rome." });
    expect(draftReceipt(withReceipt, { ...receipt, receiptId: "rcp_rome-taxi" }, "mario")).toMatchObject({ ok: true });
  });
});

describe("fetchReceipt", () => {
  afterEach(() => vi.unstubAllGlobals());

  it("says OpenReceipts is unavailable when it cannot be reached, as before it is deployed", async () => {
    vi.stubGlobal("fetch", vi.fn().mockRejectedValue(new TypeError("Failed to fetch")));
    await expect(fetchReceipt("rcp_rome-trattoria")).rejects.toThrow("OpenReceipts is not available right now.");
  });

  it.each([
    ["do not add up", 100, 200],
    ["are not whole cents", 99.5, 99.5],
  ])("refuses a receipt whose amounts %s", async (_case, line, total) => {
    const lines = [{ line_id: "l1", description: "Ride", line_total_cents: line }];
    vi.stubGlobal("fetch", async () => Response.json({ receipt: { receipt_id: "rcp_1", merchant: "Taxi", total_cents: total, lines } }));
    await expect(fetchReceipt("rcp_1")).rejects.toThrow();
  });
});
