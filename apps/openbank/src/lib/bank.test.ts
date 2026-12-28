import { beforeEach, describe, expect, it, vi } from "vitest";
import type { Db } from "@/db/client";
import { DEMO_PAYEE_MEMBER, DEMO_PAYER_MEMBER, ensureSession } from "@/db/seed";
import { emptyTestDb } from "@/db/test-db";
import { Bank, findCardTransaction, findTransferByIntent, type PaymentIntent } from "./bank";

const intent: PaymentIntent = {
  id: "pi_demo-01",
  payerMemberId: "mario",
  payeeMemberId: "jorge",
  amountCents: 5000,
  reserveCents: 3000,
  currency: "EUR",
  expiresAt: new Date(Date.now() + 5 * 60 * 1000),
  outdated: false,
};

const SESSION = "00000000-0000-4000-8000-000000000001";
const OTHER_SESSION = "00000000-0000-4000-8000-000000000002";

describe("Bank.transfer", () => {
  let db: Db;
  let bank: Bank;
  let DEMO_PAYER_ID: string;
  let DEMO_PAYEE_ID: string;

  beforeEach(async () => {
    db = await emptyTestDb();
    await ensureSession(db, SESSION);
    bank = new Bank(db, SESSION);
    DEMO_PAYER_ID = (await bank.getMemberAccount(DEMO_PAYER_MEMBER))!.id;
    DEMO_PAYEE_ID = (await bank.getMemberAccount(DEMO_PAYEE_MEMBER))!.id;
  });

  it("opens the demo accounts once per session", async () => {
    await ensureSession(db, SESSION);
    expect(await bank.listAccounts()).toHaveLength(3);
    expect(await new Bank(db, OTHER_SESSION).listAccounts()).toEqual([]);
  });

  it("finds the transfer that paid an intent, with member ids, for SplitFlow's reconciliation", async () => {
    expect(await findTransferByIntent(db, intent.id)).toBeNull();
    const result = await bank.transfer(intent, "key-1");
    if (!result.ok) throw new Error(result.message);

    expect(await findTransferByIntent(db, intent.id)).toMatchObject({
      transferId: result.transfer.id,
      amountCents: 5000,
      fromMemberId: "mario",
      toMemberId: "jorge",
    });
  });

  it("pays from the visitor's own session only", async () => {
    await ensureSession(db, OTHER_SESSION);
    const other = new Bank(db, OTHER_SESSION);
    expect((await other.transfer(intent, "key-1")).ok).toBe(true);

    expect((await other.getMemberAccount(DEMO_PAYER_MEMBER))?.balanceCents).toBe(3000);
    expect((await bank.getAccount(DEMO_PAYER_ID))?.balanceCents).toBe(8000);
    expect(await other.getAccount(DEMO_PAYER_ID)).toBeUndefined();
  });

  it("pays the demo case down to the reserve: 80 - 50 leaves 30", async () => {
    const result = await bank.transfer(intent, "key-1");

    expect(result).toMatchObject({ ok: true, replayed: false, transfer: { amountCents: 5000, intentId: intent.id } });
    expect(await bank.getAccount(DEMO_PAYER_ID)).toMatchObject({ balanceCents: 3000, version: 1 });
    expect(await bank.getAccount(DEMO_PAYEE_ID)).toMatchObject({ balanceCents: 30000, version: 1 });
  });

  it("writes two ledger entries that sum to zero", async () => {
    const result = await bank.transfer(intent, "key-1");
    if (!result.ok) throw new Error(result.message);

    const entries = [...(await bank.listEntries(DEMO_PAYER_ID)), ...(await bank.listEntries(DEMO_PAYEE_ID))];
    expect(entries).toHaveLength(2);
    expect(entries.every((entry) => entry.transferId === result.transfer.id && entry.intentId === intent.id)).toBe(true);
    expect(entries.reduce((sum, entry) => sum + entry.amountCents, 0)).toBe(0);
  });

  it("lists every account's history in three queries, for this session only", async () => {
    await ensureSession(db, OTHER_SESSION);
    await new Bank(db, OTHER_SESSION).transfer({ ...intent, id: "pi_other" }, "key-other");
    await bank.transfer(intent, "key-1");

    const select = vi.spyOn(db, "select");
    const statements = await bank.listStatements();
    expect(select).toHaveBeenCalledTimes(3);
    select.mockRestore();

    const GONZALO_ID = (await bank.getMemberAccount("gonzalo"))!.id;
    expect(statements.map(({ id, entries }) => [id, entries.map((entry) => [entry.intentId, entry.amountCents])])).toEqual([
      [GONZALO_ID, []],
      [DEMO_PAYEE_ID, [[intent.id, 5000]]],
      [DEMO_PAYER_ID, [[intent.id, -5000]]],
    ]);
    expect(statements.map((statement) => statement.cardPayments.map((payment) => payment.amountCents))).toEqual([[], [], [1800, 5400]]);
  });

  it("opens no transaction for a session that already exists", async () => {
    const transaction = vi.spyOn(db, "transaction");
    await ensureSession(db, SESSION);
    expect(transaction).not.toHaveBeenCalled();
    transaction.mockRestore();
  });

  it("replays the same key and intent without moving money twice", async () => {
    const first = await bank.transfer(intent, "key-1");
    const second = await bank.transfer(intent, "key-1");

    expect(second).toMatchObject({ ok: true, replayed: true });
    expect(first.ok && second.ok && second.transfer.id === first.transfer.id).toBe(true);
    expect((await bank.getAccount(DEMO_PAYER_ID))?.balanceCents).toBe(3000);
    expect(await bank.listEntries(DEMO_PAYER_ID)).toHaveLength(1);
  });

  it("still replays a payment after recording it changed the group", async () => {
    await bank.transfer(intent, "key-1");

    expect(await bank.transfer({ ...intent, outdated: true }, "key-1")).toMatchObject({ ok: true, replayed: true });
    expect(await bank.transfer({ ...intent, outdated: true }, "key-2")).toMatchObject({ ok: false, code: "INTENT_ALREADY_PAID" });
  });

  it("refuses the same key for another intent", async () => {
    await bank.transfer(intent, "key-1");

    expect(await bank.transfer({ ...intent, id: "pi_other", amountCents: 100 }, "key-1")).toMatchObject({
      ok: false,
      code: "IDEMPOTENCY_CONFLICT",
    });
  });

  it("pays an intent only once, even with another key", async () => {
    await bank.transfer({ ...intent, amountCents: 1000 }, "key-1");

    expect(await bank.transfer({ ...intent, amountCents: 1000 }, "key-2")).toMatchObject({
      ok: false,
      code: "INTENT_ALREADY_PAID",
    });
    expect((await bank.getAccount(DEMO_PAYER_ID))?.balanceCents).toBe(7000);
  });

  it("does not let two confirmations at once spend the same balance", async () => {
    const results = await Promise.all([
      bank.transfer({ ...intent, id: "pi_a" }, "key-a"),
      bank.transfer({ ...intent, id: "pi_b" }, "key-b"),
    ]);

    expect(results.filter((result) => result.ok)).toHaveLength(1);
    expect((await bank.getAccount(DEMO_PAYER_ID))?.balanceCents).toBe(3000);
  });

  it.each([
    ["one cent over the reserve", { amountCents: 5001 }, "RESERVE_BREACH"],
    ["more than the balance", { amountCents: 8001, reserveCents: 0 }, "INSUFFICIENT_FUNDS"],
    ["a zero amount", { amountCents: 0 }, "INVALID_REQUEST"],
    ["a fractional amount", { amountCents: 10.5 }, "INVALID_REQUEST"],
    ["a negative reserve", { reserveCents: -1 }, "INVALID_REQUEST"],
    ["another currency", { currency: "USD" }, "INVALID_REQUEST"],
    ["an expired intent", { expiresAt: new Date(Date.now() - 1) }, "INTENT_EXPIRED"],
    ["an intent planned before the group changed", { outdated: true }, "INTENT_OUTDATED"],
    ["the same person twice", { payeeMemberId: "mario" }, "INVALID_REQUEST"],
    ["a payee with no account", { payeeMemberId: "nobody" }, "ACCOUNT_NOT_FOUND"],
  ] as const)("refuses %s and changes nothing", async (_name, change, code) => {
    expect(await bank.transfer({ ...intent, ...change }, "key-1")).toMatchObject({ ok: false, code });
    expect(await bank.getAccount(DEMO_PAYER_ID)).toMatchObject({ balanceCents: 8000, version: 0 });
    expect(await bank.listEntries(DEMO_PAYER_ID)).toHaveLength(0);
  });

  it("does not let a refused key block a later valid transfer", async () => {
    await bank.transfer({ ...intent, amountCents: 9000 }, "key-1");

    expect((await bank.transfer(intent, "key-1")).ok).toBe(true);
  });

  it("quotes the balance after without changing anything", async () => {
    expect(await bank.quote(intent)).toMatchObject({ ok: true, balanceAfterCents: 3000 });
    expect(await bank.getAccount(DEMO_PAYER_ID)).toMatchObject({ balanceCents: 8000, version: 0 });
  });
});

describe("card transactions", () => {
  let db: Db;

  beforeEach(async () => {
    db = await emptyTestDb();
    await ensureSession(db, SESSION);
    await ensureSession(db, OTHER_SESSION);
  });

  it("lists the payer's synthetic card payments, newest first, in this session only", async () => {
    const bank = new Bank(db, SESSION);
    const payer = (await bank.getMemberAccount(DEMO_PAYER_MEMBER))!;
    const otherPayer = (await new Bank(db, OTHER_SESSION).getMemberAccount(DEMO_PAYER_MEMBER))!;

    expect((await bank.listCardTransactions(payer.id)).map((t) => t.amountCents)).toEqual([1800, 5400]);
    expect(await bank.listCardTransactions(otherPayer.id)).toEqual([]);
  });

  it("finds a card payment with its member id, for SplitFlow's import", async () => {
    const bank = new Bank(db, SESSION);
    const [latest] = await bank.listCardTransactions((await bank.getMemberAccount(DEMO_PAYER_MEMBER))!.id);

    expect(await findCardTransaction(db, latest!.id)).toMatchObject({ memberId: "mario", amountCents: 1800, currency: "EUR" });
    expect(await findCardTransaction(db, "tx_unknown")).toBeNull();
  });
});
