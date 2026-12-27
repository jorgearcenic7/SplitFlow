import { eq } from "drizzle-orm";
import { expect, it, vi } from "vitest";
import { listGroups } from "@/lib/group-repository";
import { DEMO_GROUPS } from "@/lib/groups";
import { demoSessions } from "./schema";
import { deleteExpiredSessions, ensureSession } from "./seed";
import { emptyTestDb } from "./test-db";

const SESSION = "00000000-0000-4000-8000-000000000001";
const EXPIRED_SESSION = "00000000-0000-4000-8000-000000000002";

it("seeds a new session once, and opens no transaction when it already exists", async () => {
  const db = await emptyTestDb();
  const transaction = vi.spyOn(db, "transaction");

  await ensureSession(db, SESSION);
  const seeded = await listGroups(db, SESSION);
  await ensureSession(db, SESSION);

  // The same groups, whose expenses have ids of their own in each session.
  const withoutIds = (groups: typeof DEMO_GROUPS) => groups.map((g) => ({ ...g, expenses: g.expenses.map((e) => ({ ...e, id: "" })) }));
  expect(withoutIds(seeded)).toEqual(withoutIds([...DEMO_GROUPS].sort((a, b) => a.id.localeCompare(b.id))));
  expect(await listGroups(db, SESSION)).toEqual(seeded);
  expect(transaction).toHaveBeenCalledTimes(1);
  transaction.mockRestore();
});

it("drops sessions older than a day, with their groups, and keeps the others", async () => {
  const db = await emptyTestDb();
  await ensureSession(db, SESSION);
  await ensureSession(db, EXPIRED_SESSION);
  await db.update(demoSessions).set({ createdAt: new Date(Date.now() - 25 * 60 * 60 * 1000) }).where(eq(demoSessions.id, EXPIRED_SESSION));

  await deleteExpiredSessions(db);

  expect(await listGroups(db, EXPIRED_SESSION)).toEqual([]);
  expect(await listGroups(db, SESSION)).toHaveLength(DEMO_GROUPS.length);
});
