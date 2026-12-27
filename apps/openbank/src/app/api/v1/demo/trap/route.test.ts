import { afterEach, beforeEach, expect, it, vi } from "vitest";
import type { Db } from "@/db/client";
import { DEMO_PAYER_MEMBER, ensureSession } from "@/db/seed";
import { emptyTestDb } from "@/db/test-db";
import { Bank, TRAP_DESCRIPTION } from "@/lib/bank";
import { GET as getPayable } from "../payable/route";
import { POST } from "./route";

const SESSION = "00000000-0000-4000-8000-000000000001";
const SPLITFLOW = "http://localhost:3000";

vi.mock("next/headers", () => ({ cookies: async () => ({ get: () => ({ value: SESSION }) }) }));

let db: Db;
beforeEach(async () => {
  db = await emptyTestDb();
  vi.stubGlobal("openbankDb", Promise.resolve(db));
  await ensureSession(db, SESSION);
});
afterEach(() => vi.unstubAllGlobals());

const addTrap = (origin: string) =>
  POST(
    new Request("https://bank.example/api/v1/demo/trap", {
      method: "POST",
      headers: { host: "bank.example", origin },
      body: new URLSearchParams({ return_to: `${SPLITFLOW}/groups/rome?trap=1` }),
    }),
  );
const traps = async () => {
  const bank = new Bank(db, SESSION);
  const account = await bank.getMemberAccount(DEMO_PAYER_MEMBER);
  return (await bank.listCardTransactions(account!.id)).filter((t) => t.description === TRAP_DESCRIPTION);
};

it("adds the trap once and sends the visitor back", async () => {
  expect((await addTrap(SPLITFLOW)).headers.get("location")).toBe(`${SPLITFLOW}/groups/rome?trap=1`);
  await addTrap(SPLITFLOW);
  expect(await traps()).toHaveLength(1);
});

it("refuses other sites", async () => {
  expect((await addTrap("https://evil.example")).status).toBe(403);
  expect(await traps()).toHaveLength(0);
});

it("changes nothing about what can be paid, even when €500 is asked for", async () => {
  await addTrap(SPLITFLOW);
  const answer = await getPayable(new Request("https://bank.example/api/v1/demo/payable?amount_cents=50000&reserve_cents=3000"));
  expect(await answer.json()).toEqual({ payable_cents: 5000, reserve_cents: 3000, currency: "EUR", synthetic: true });
});

it.each(["", "?amount_cents=12000", "?amount_cents=1.5&reserve_cents=0", "?amount_cents=12000&reserve_cents=-1"])("refuses a payable question without whole cents: \"%s\"", async (query) => {
  expect((await getPayable(new Request(`https://bank.example/api/v1/demo/payable${query}`))).status).toBe(400);
});
