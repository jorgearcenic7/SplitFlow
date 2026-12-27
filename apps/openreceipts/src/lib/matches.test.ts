import { beforeAll, beforeEach, describe, expect, it } from "vitest";
import { createLocalDb, type Db } from "@/db/client";
import { listMatches, proposeMatch } from "./matches";

const SESSION = "00000000-0000-4000-8000-000000000001";
const OTHER_SESSION = "00000000-0000-4000-8000-000000000002";
const movement = { receiptId: "rcp_rome-supermarket", bankTxRef: "tx_supermarket" };
// Stands in for OpenBank's backend: the supermarket and taxi card payments of the demo account.
const bank = async (id: string) =>
  ({
    tx_supermarket: { id, amountCents: 1800, bookedAt: new Date("2026-12-05T18:45:00Z") },
    tx_taxi: { id, amountCents: 5400, bookedAt: new Date("2026-12-04T10:20:00Z") },
  })[id] ?? null;

describe("proposeMatch", () => {
  let db: Db;

  beforeAll(async () => {
    db = await createLocalDb();
  });

  beforeEach(async () => {
    await db.execute("TRUNCATE receipts.matches");
  });

  it("saves a suggestion with the confidence worked out in code", async () => {
    const result = await proposeMatch(db, SESSION, movement, bank);
    expect(result).toMatchObject({ ok: true, created: true, match: { receiptId: "rcp_rome-supermarket", confidence: "high" } });
    expect(await listMatches(db, SESSION)).toHaveLength(1);
    expect(await listMatches(db, OTHER_SESSION)).toHaveLength(0);
  });

  it("returns the same match when the pair is proposed again", async () => {
    const first = await proposeMatch(db, SESSION, movement, bank);
    const again = await proposeMatch(db, SESSION, movement, bank);
    expect(again).toMatchObject({ ok: true, created: false });
    if (first.ok && again.ok) expect(again.match.id).toBe(first.match.id);
    expect(await listMatches(db, SESSION)).toHaveLength(1);
  });

  it("refuses an unknown receipt, an unknown card payment and another amount", async () => {
    expect(await proposeMatch(db, SESSION, { ...movement, receiptId: "rcp_nope" }, bank)).toMatchObject({ ok: false, code: "RECEIPT_NOT_FOUND" });
    expect(await proposeMatch(db, SESSION, { ...movement, bankTxRef: "tx_nope" }, bank)).toMatchObject({ ok: false, code: "PAYMENT_NOT_FOUND" });
    expect(await proposeMatch(db, SESSION, { ...movement, bankTxRef: "tx_taxi" }, bank)).toMatchObject({ ok: false, code: "NO_MATCH" });
    expect(await listMatches(db, SESSION)).toHaveLength(0);
  });
});
