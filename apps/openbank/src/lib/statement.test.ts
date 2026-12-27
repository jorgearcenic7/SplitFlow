import { expect, it } from "vitest";
import type { AccountStatement } from "./bank";
import { statementLines } from "./statement";

const account = (id: string, holder: string, cents: number[]): AccountStatement => ({
  id,
  sessionId: "s",
  holder,
  splitflowMemberId: id,
  balanceCents: 0,
  version: 1,
  entries: cents.map((amountCents) => ({ id: `le_${id}`, accountId: id, transferId: "tr_1", intentId: "pi_1", amountCents, createdAt: new Date("2026-12-27") })),
  cardPayments: [],
});

it("names the other side of a transfer and lists the newest line first", () => {
  const mario = account("mario", "Mario", [-5000]);
  const jorge = account("jorge", "Jorge", [5000]);
  mario.cardPayments = [{ id: "tx_1", accountId: "mario", description: "Taxi", amountCents: 5400, currency: "EUR", bookedAt: new Date("2026-12-04") }];

  expect(statementLines(mario, [mario, jorge]).map(({ title, amountCents }) => [title, amountCents])).toEqual([
    ["Transfer to Jorge", -5000],
    ["Taxi", -5400],
  ]);
  expect(statementLines(jorge, [mario, jorge]).map(({ title, amountCents }) => [title, amountCents])).toEqual([["Transfer from Mario", 5000]]);
});
