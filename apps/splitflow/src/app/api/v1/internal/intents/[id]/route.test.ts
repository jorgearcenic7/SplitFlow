import { eq, sql } from "drizzle-orm";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { Db } from "@/db/client";
import { groups, paymentIntents } from "@/db/schema";
import { ensureSession } from "@/db/seed";
import { emptyTestDb } from "@/db/test-db";
import { findGroup } from "@/lib/group-repository";
import { s2sSecret } from "@/lib/http";
import { GET } from "./route";

const SESSION = "00000000-0000-4000-8000-000000000001";
const INTENT_ID = "pi_demo-01";

describe("GET /api/v1/internal/intents/:id", () => {
  let db: Db;

  /** What every saved expense, import and payment does to its group (see group-repository.ts). */
  const changeGroup = async (slug: string) => {
    const { rowId } = (await findGroup(db, SESSION, slug))!;
    await db.update(groups).set({ version: sql`${groups.version} + 1` }).where(eq(groups.id, rowId));
  };
  const isOutdated = async () => {
    const request = new Request("https://splitflow.example", { headers: { authorization: `Bearer ${s2sSecret()}` } });
    const response = await GET(request, { params: Promise.resolve({ id: INTENT_ID }) });
    return (await response.json()).intent.outdated;
  };

  beforeEach(async () => {
    db = await emptyTestDb();
    vi.stubGlobal("splitflowDb", Promise.resolve(db));
    await ensureSession(db, SESSION);
    const { rowId, group } = (await findGroup(db, SESSION, "rome"))!;
    await db.insert(paymentIntents).values({
      id: INTENT_ID,
      groupId: rowId,
      groupVersion: group.version,
      payerId: "mario",
      payeeId: "jorge",
      debtCents: 12000,
      amountCents: 5000,
      reserveCents: 3000,
      bankBalanceCents: 8000,
      currency: "EUR",
      createdAt: new Date(),
      expiresAt: new Date(Date.now() + 60_000),
    });
  });
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("tells Tessel Bank that a plan is outdated once its group changes", async () => {
    expect(await isOutdated()).toBe(false);
    await changeGroup("rome");
    expect(await isOutdated()).toBe(true);
  });

  it("keeps a plan valid when another group changes", async () => {
    await changeGroup("flat");
    expect(await isOutdated()).toBe(false);
  });
});
