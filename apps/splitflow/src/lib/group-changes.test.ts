import { beforeEach, describe, expect, it } from "vitest";
import type { Db } from "@/db/client";
import { ensureSession } from "@/db/seed";
import { emptyTestDb } from "@/db/test-db";
import { createGroup, deleteExpense, getGroup, updateExpense } from "./group-repository";
import { DEMO_MEMBERS, groupBalances, type Group } from "./groups";
import { importBankTransaction } from "./imports";

const SESSION = "00000000-0000-4000-8000-000000000001";
const OTHER_SESSION = "00000000-0000-4000-8000-000000000002";
const TX = "tx_00000000-0000-4000-8000-0000000000aa";

const importTaxi = (db: Db) =>
  importBankTransaction(db, SESSION, "rome", TX, async () => ({
    ok: true,
    transaction: { id: TX, memberId: "mario", description: "Taxi", amountCents: 5400, currency: "EUR", date: "2026-12-04" },
  }));

describe("changing a group", () => {
  let db: Db;
  let rome: Group;
  beforeEach(async () => {
    db = await emptyTestDb();
    await ensureSession(db, SESSION);
    rome = (await getGroup(db, SESSION, "rome"))!;
  });

  it("edits an expense, its shares and its date: a €300 hotel leaves Mario owing €100", async () => {
    const hotel = rome.expenses[0]!;
    const shares = hotel.shares.map((s) => ({ ...s, cents: 10000 }));
    const result = await updateExpense(db, SESSION, "rome", hotel.id, { ...hotel, amountCents: 30000, shares, date: "2026-12-07" });
    if (!result.ok) throw new Error(result.message);

    expect(result.group.version).toBe(1);
    expect(result.group.expenses.at(-1)).toMatchObject({ id: hotel.id, amountCents: 30000, date: "2026-12-07" });
    expect(groupBalances(result.group).get("mario")).toBe(-10000);
  });

  it("refuses an edit whose shares do not add up", async () => {
    const hotel = rome.expenses[0]!;
    expect(await updateExpense(db, SESSION, "rome", hotel.id, { ...hotel, amountCents: 1 })).toMatchObject({ code: "RULE_BROKEN" });
  });

  it("deletes an expense and updates the balances", async () => {
    const result = await deleteExpense(db, SESSION, "rome", rome.expenses[0]!.id);
    expect(result.ok && result.group.expenses).toHaveLength(2);
    expect(result.ok && groupBalances(result.group).get("mario")).toBe(0);
  });

  it("touches no other group or visitor", async () => {
    await ensureSession(db, OTHER_SESSION);
    const { id } = rome.expenses[0]!;
    expect(await deleteExpense(db, OTHER_SESSION, "rome", id)).toMatchObject({ code: "NOT_FOUND" });
    expect(await updateExpense(db, SESSION, "flat", id, rome.expenses[0]!)).toMatchObject({ code: "NOT_FOUND" });
    expect((await getGroup(db, SESSION, "rome"))?.expenses).toHaveLength(3);
  });

  it("keeps the bank's payer and amount on an import, and lets it be imported again once deleted", async () => {
    const imported = await importTaxi(db);
    const taxi = "group" in imported && imported.group.expenses.find((e) => e.bankTxId === TX);
    if (!taxi) throw new Error(imported.status);

    expect(await updateExpense(db, SESSION, "rome", taxi.id, { ...taxi, payerId: "jorge" })).toMatchObject({ code: "RULE_BROKEN" });
    const onlyMario = [{ memberId: "mario", cents: 5400 }];
    expect(await updateExpense(db, SESSION, "rome", taxi.id, { ...taxi, shares: onlyMario })).toMatchObject({ ok: true });

    await deleteExpense(db, SESSION, "rome", taxi.id);
    expect((await importTaxi(db)).status).toBe("imported");
  });

  it("creates an empty group in the visitor's session", async () => {
    const group = await createGroup(db, SESSION, "Ski weekend", DEMO_MEMBERS.slice(1));
    expect(group).toMatchObject({ name: "Ski weekend", expenses: [], members: [{ id: "gonzalo" }, { id: "mario" }] });
    expect(await getGroup(db, OTHER_SESSION, group.id)).toBeNull();
  });
});
