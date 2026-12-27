import { expect, it, vi } from "vitest";
import { listGroups } from "@/lib/group-repository";
import { ensureSession } from "./seed";
import { emptyTestDb } from "./test-db";

const SESSION = "00000000-0000-4000-8000-000000000001";

it("seeds a new session once, and opens no transaction when it already exists", async () => {
  const db = await emptyTestDb();
  const transaction = vi.spyOn(db, "transaction");

  await ensureSession(db, SESSION);
  const seeded = await listGroups(db, SESSION);
  await ensureSession(db, SESSION);

  expect(seeded.length).toBeGreaterThan(0);
  expect(await listGroups(db, SESSION)).toEqual(seeded);
  expect(transaction).toHaveBeenCalledTimes(1);
  transaction.mockRestore();
});
