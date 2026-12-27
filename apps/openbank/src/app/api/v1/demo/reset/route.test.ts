import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { Db } from "@/db/client";
import { ensureSession } from "@/db/seed";
import { emptyTestDb } from "@/db/test-db";
import { Bank } from "@/lib/bank";
import { POST } from "./route";

const SESSION = "00000000-0000-4000-8000-000000000001";
const SPLITFLOW = "http://localhost:3000";

vi.mock("next/headers", () => ({ cookies: async () => ({ get: () => ({ value: SESSION }), set: () => undefined }) }));

const reset = (origin: string, returnTo = `${SPLITFLOW}/groups/rome`) =>
  POST(
    new Request("https://bank.example/api/v1/demo/reset", {
      method: "POST",
      headers: { host: "bank.example", origin },
      body: new URLSearchParams({ return_to: returnTo }),
    }),
  );

describe("POST /api/v1/demo/reset", () => {
  let db: Db;
  const accounts = () => new Bank(db, SESSION).listAccounts();

  beforeEach(async () => {
    db = await emptyTestDb();
    vi.stubGlobal("openbankDb", Promise.resolve(db));
    await ensureSession(db, SESSION);
  });
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it.each(["https://evil.example", "null"])("refuses a reset started from %s", async (origin) => {
    expect((await reset(origin)).status).toBe(403);
    expect(await accounts()).toHaveLength(2);
  });

  it.each(["https://bank.example", SPLITFLOW])("deletes the session when %s asks", async (origin) => {
    const response = await reset(origin);
    expect(response.status).toBe(303);
    expect(response.headers.get("location")).toBe(`${SPLITFLOW}/groups/rome`);
    expect(await accounts()).toEqual([]);
  });

  it.each(["https://evil.example/", "//evil.example", "http://["])("never sends the visitor to %s", async (returnTo) => {
    expect((await reset(SPLITFLOW, returnTo)).headers.get("location")).toBe("/");
  });
});
