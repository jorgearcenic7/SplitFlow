import { describe, expect, it } from "vitest";
import { readExpense } from "./expense-body";

const read = (date: string) =>
  readExpense(
    new Request("http://localhost:3000", {
      method: "POST",
      body: JSON.stringify({ description: "Taxi", date, payer_id: "mario", amount_cents: 100, shares: [{ member_id: "mario", cents: 100 }] }),
    }),
  );

describe("readExpense", () => {
  it("keeps the day it was paid", async () => {
    expect(await read("2026-12-04")).toMatchObject({ date: "2026-12-04" });
  });

  it.each(["0000-01-01", "2026-02-30", "yesterday"])("refuses %s, which the database cannot save", async (date) => {
    expect(await read(date)).toBeNull();
  });
});
