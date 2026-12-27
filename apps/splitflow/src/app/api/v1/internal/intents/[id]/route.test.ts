import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { Db } from "@/db/client";
import { ensureSession } from "@/db/seed";
import { emptyTestDb } from "@/db/test-db";
import { addExpense } from "@/lib/group-repository";
import { s2sSecret } from "@/lib/http";
import { createPaymentIntent } from "@/lib/intents";
import { GET } from "./route";

const SESSION = "00000000-0000-4000-8000-000000000001";

const taxi = { description: "Taxi", payerId: "mario", amountCents: 1000, shares: [{ memberId: "jorge", cents: 1000 }] };

describe("GET /api/v1/internal/intents/:id", () => {
  let db: Db;
  let intentId: string;

  const isOutdated = async () => {
    const request = new Request("https://splitflow.example", { headers: { authorization: `Bearer ${s2sSecret()}` } });
    const response = await GET(request, { params: Promise.resolve({ id: intentId }) });
    return (await response.json()).intent.outdated;
  };

  beforeEach(async () => {
    db = await emptyTestDb();
    vi.stubGlobal("splitflowDb", Promise.resolve(db));
    await ensureSession(db, SESSION);
    const plan = await createPaymentIntent(db, SESSION, "mario", { groupId: "rome", bankBalanceCents: 8000, reserveCents: 3000 });
    if (!plan.ok) throw new Error(plan.reason);
    intentId = plan.intentId;
  });
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("tells Tessel Bank that a plan is outdated once its group's expenses change", async () => {
    expect(await isOutdated()).toBe(false);

    expect((await addExpense(db, SESSION, "rome", taxi)).ok).toBe(true);

    expect(await isOutdated()).toBe(true);
  });

  it("keeps a plan valid when another group changes", async () => {
    const cleaning = { description: "Cleaning", payerId: "jorge", amountCents: 1000, shares: [{ memberId: "gonzalo", cents: 1000 }] };
    expect((await addExpense(db, SESSION, "flat", cleaning)).ok).toBe(true);

    expect(await isOutdated()).toBe(false);
  });
});
