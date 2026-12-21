import { beforeAll, beforeEach, describe, expect, it } from "vitest";
import { createLocalDb, type Db } from "@/db/client";
import { listMatches, proposeMatch } from "./matches";

const SESSION = "00000000-0000-4000-8000-000000000001";
const OTHER_SESSION = "00000000-0000-4000-8000-000000000002";
const movement = { receiptId: "rcp_rome-trattoria", bankTxRef: "obk_card_7f3a21", amountCents: 9750 };

describe("proposeMatch", () => {
  let db: Db;

  beforeAll(async () => {
    db = await createLocalDb();
  });

  beforeEach(async () => {
    await db.execute("TRUNCATE receipts.matches");
  });

  it("saves a suggestion with the confidence worked out in code", async () => {
    const result = await proposeMatch(db, SESSION, movement);
    expect(result).toMatchObject({ ok: true, created: true, match: { receiptId: "rcp_rome-trattoria", confidence: "high" } });
    expect(await listMatches(db, SESSION)).toHaveLength(1);
    expect(await listMatches(db, OTHER_SESSION)).toHaveLength(0);
  });

  it("returns the same match when the pair is proposed again", async () => {
    const first = await proposeMatch(db, SESSION, movement);
    const again = await proposeMatch(db, SESSION, movement);
    expect(again).toMatchObject({ ok: true, created: false });
    if (first.ok && again.ok) expect(again.match.id).toBe(first.match.id);
    expect(await listMatches(db, SESSION)).toHaveLength(1);
  });

  it("refuses an unknown receipt and a movement that matches nothing", async () => {
    expect(await proposeMatch(db, SESSION, { ...movement, receiptId: "rcp_nope" })).toMatchObject({ ok: false, code: "RECEIPT_NOT_FOUND" });
    expect(await proposeMatch(db, SESSION, { ...movement, bankTxRef: "obk_card_other", amountCents: 1 })).toMatchObject({ ok: false, code: "NO_MATCH" });
    expect(await listMatches(db, SESSION)).toHaveLength(0);
  });
});
