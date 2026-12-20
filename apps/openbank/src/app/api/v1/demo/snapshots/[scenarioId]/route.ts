import { DEMO_PAYER_MEMBER } from "@/db/seed";
import { apiError } from "@/lib/http";
import { getBank } from "@/lib/visitor";

/** Scenario id → the SplitFlow member whose balance it reads. */
const SCENARIOS: Record<string, string> = { rome: DEMO_PAYER_MEMBER };
const SNAPSHOT_TTL_MS = 5 * 60 * 1000;

/**
 * The demo payer's balance for a scenario. A snapshot only informs a plan: it never
 * authorizes a payment, which the bank checks again at transfer time.
 */
export async function GET(_request: Request, { params }: RouteContext<"/api/v1/demo/snapshots/[scenarioId]">) {
  const { scenarioId } = await params;
  const memberId = SCENARIOS[scenarioId];
  const account = memberId && (await (await getBank()).getMemberAccount(memberId));
  if (!account) {
    return apiError("NOT_FOUND", "Unknown demo scenario.");
  }
  return Response.json({
    scenario_id: scenarioId,
    account_id: account.id,
    holder: account.holder,
    balance_cents: account.balanceCents,
    currency: "EUR",
    snapshot_id: `snap_${account.id}_v${account.version}`,
    expires_at: new Date(Date.now() + SNAPSHOT_TTL_MS).toISOString(),
    synthetic: true,
  });
}
