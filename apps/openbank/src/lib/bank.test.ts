import { beforeEach, describe, expect, it } from "vitest";
import { Bank, type TransferRequest } from "./bank";

const request: TransferRequest = {
  fromAccountId: "payer",
  toAccountId: "payee",
  amountCents: 5000,
  reserveCents: 3000,
  reference: "intent-demo-01",
};

describe("Bank.transfer", () => {
  let bank: Bank;

  beforeEach(() => {
    bank = new Bank([
      { id: "payer", holder: "Payer", balanceCents: 8000 },
      { id: "payee", holder: "Payee", balanceCents: 1000 },
    ]);
  });

  it("pays the demo case down to the reserve: 80 - 50 leaves 30", () => {
    const result = bank.transfer(request, "key-1");

    expect(result.ok).toBe(true);
    expect(bank.getAccount("payer")).toMatchObject({ balanceCents: 3000, version: 1 });
    expect(bank.getAccount("payee")).toMatchObject({ balanceCents: 6000, version: 1 });
  });

  it("writes two ledger entries that sum to zero", () => {
    const result = bank.transfer(request, "key-1");
    if (!result.ok) throw new Error(result.message);

    const entries = [...bank.listEntries("payer"), ...bank.listEntries("payee")];
    expect(entries).toHaveLength(2);
    expect(entries.every((entry) => entry.transferId === result.transfer.id)).toBe(true);
    expect(entries.reduce((sum, entry) => sum + entry.amountCents, 0)).toBe(0);
  });

  it("replays the same key and request without moving money twice", () => {
    const first = bank.transfer(request, "key-1");
    const second = bank.transfer(request, "key-1");

    expect(second).toMatchObject({ ok: true, replayed: true });
    expect(first.ok && second.ok && second.transfer.id === first.transfer.id).toBe(true);
    expect(bank.getAccount("payer")?.balanceCents).toBe(3000);
    expect(bank.listEntries("payer")).toHaveLength(1);
  });

  it("refuses the same key with another request", () => {
    bank.transfer(request, "key-1");

    expect(bank.transfer({ ...request, amountCents: 100 }, "key-1")).toMatchObject({
      ok: false,
      code: "IDEMPOTENCY_CONFLICT",
    });
    expect(bank.getAccount("payer")?.balanceCents).toBe(3000);
  });

  it.each([
    ["one cent over the reserve", { amountCents: 5001 }, "RESERVE_BREACH"],
    ["more than the balance", { amountCents: 8001, reserveCents: 0 }, "INSUFFICIENT_FUNDS"],
    ["a zero amount", { amountCents: 0 }, "INVALID_REQUEST"],
    ["a fractional amount", { amountCents: 10.5 }, "INVALID_REQUEST"],
    ["a negative reserve", { reserveCents: -1 }, "INVALID_REQUEST"],
    ["an empty reference", { reference: "" }, "INVALID_REQUEST"],
    ["the same account twice", { toAccountId: "payer" }, "INVALID_REQUEST"],
    ["an unknown account", { toAccountId: "nobody" }, "ACCOUNT_NOT_FOUND"],
  ] as const)("refuses %s and changes nothing", (_name, change, code) => {
    expect(bank.transfer({ ...request, ...change }, "key-1")).toMatchObject({ ok: false, code });
    expect(bank.getAccount("payer")).toMatchObject({ balanceCents: 8000, version: 0 });
    expect(bank.listEntries("payer")).toHaveLength(0);
  });

  it("accepts a transfer that leaves exactly the reserve", () => {
    expect(bank.transfer({ ...request, amountCents: 5000, reserveCents: 3000 }, "key-1").ok).toBe(true);
  });

  it("does not let a refused key block a later valid transfer", () => {
    bank.transfer({ ...request, amountCents: 9000 }, "key-1");

    expect(bank.transfer(request, "key-1").ok).toBe(true);
  });
});
