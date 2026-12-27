import { count, desc, eq } from "drizzle-orm";
import type { Db } from "@/db/client";
import { agentActivity, groups, paymentIntents, settlements } from "@/db/schema";

export type Actor = "agent" | "code" | "person" | "bank";
export type Effect = "read" | "write" | "irreversible";

export interface ActivityEvent {
  actor: Actor;
  step: string;
  tool?: string;
  effect?: Effect;
  authorizedBy?: string;
  outcome: string;
  ref?: string;
  dedupeKey?: string;
}

export type ActivityRow = typeof agentActivity.$inferSelect;

/** Events the page may report per session. Our own server events are never capped. */
const MAX_REPORTED_EVENTS = 500;
const LIST_LIMIT = 200;

/** Tool calls the page reports from the runtime's trace, both networks. Anything else is ignored. */
const TOOLS: Record<string, { network: string; step: string; effect?: Effect; authorizedBy: string }> = {
  website_get_my_debts: { network: "SplitFlow", step: "Read the visitor's debts", effect: "read", authorizedBy: "Not needed: read only" },
  website_get_group: { network: "SplitFlow", step: "Read a group's expenses and balances", effect: "read", authorizedBy: "Not needed: read only" },
  splitflow_settlement_planner: { network: "SplitFlow", step: "Asked the settlement planner agent", authorizedBy: "Not needed: no data changes" },
  splitflow_expenses: { network: "SplitFlow", step: "Asked the expenses agent", authorizedBy: "Not needed: no data changes" },
  website_import_expense: { network: "SplitFlow", step: "Imported a bank payment as an expense", effect: "irreversible", authorizedBy: "You, on this page" },
  website_plan_payment: { network: "SplitFlow", step: "Saved a payment plan", effect: "irreversible", authorizedBy: "You, on this page" },
  tesselbank: { network: "Tessel Bank", step: "Asked Tessel Bank's assistant", authorizedBy: "You, on the consent card" },
  website_list_transactions: { network: "Tessel Bank", step: "Read the card payments", effect: "read", authorizedBy: "Not needed: read only" },
  website_get_demo_balance: { network: "Tessel Bank", step: "Read the bank balance", effect: "read", authorizedBy: "Not needed: read only" },
  tesselbank_payments: { network: "Tessel Bank", step: "Asked Tessel Bank's payments agent", authorizedBy: "Not needed: no data changes" },
  website_authorize_transfer: { network: "Tessel Bank", step: "Sent the payment to Tessel Bank's window", effect: "irreversible", authorizedBy: "You, in Tessel Bank's window" },
};

/** What the runtime reported about a website action, or "done" for agent and partner calls. */
export type ToolOutcome = "done" | "succeeded" | "cancelled" | "unknown" | "error";

const OUTCOMES: Record<ToolOutcome, string> = {
  done: "Done",
  succeeded: "Succeeded",
  cancelled: "Declined, nothing was submitted",
  unknown: "Unknown, check before retrying",
  error: "Failed",
};

/** An agent's tool call as a timeline event, with who had to authorize it. null for tools we do not know. */
export function toolEvent(tool: string, outcome: ToolOutcome): ActivityEvent | null {
  const known = Object.hasOwn(TOOLS, tool) ? TOOLS[tool] : undefined;
  if (!known) return null;
  const declined = outcome === "cancelled" || outcome === "error";
  return {
    actor: "agent",
    step: `${known.network} · ${known.step}`,
    tool,
    effect: known.effect,
    authorizedBy: declined && known.effect === "irreversible" ? "Not authorized" : known.authorizedBy,
    outcome: OUTCOMES[outcome],
  };
}

export function consentEvent(peerHost: string, allowed: boolean): ActivityEvent {
  return {
    actor: "person",
    step: allowed ? `Allowed the assistant to contact ${peerHost}` : `Declined contact with ${peerHost}`,
    authorizedBy: "You, on the consent card",
    outcome: allowed ? "Allowed" : "Declined",
  };
}

/** Records events in order. Never throws: the activity log must not break the action it describes. */
export async function recordActivity(db: Db, sessionId: string, ...events: ActivityEvent[]): Promise<void> {
  if (events.length === 0) return;
  try {
    await db.insert(agentActivity).values(events.map((event) => ({ sessionId, ...event }))).onConflictDoNothing();
  } catch (error) {
    console.error("Could not record agent activity", error);
  }
}

/** Records the events the visitor's page reported, up to a fixed number per session. */
export async function recordReported(db: Db, sessionId: string, events: ActivityEvent[]): Promise<void> {
  const [row] = await db.select({ total: count() }).from(agentActivity).where(eq(agentActivity.sessionId, sessionId));
  await recordActivity(db, sessionId, ...events.slice(0, Math.max(0, MAX_REPORTED_EVENTS - (row?.total ?? 0))));
}

/** The session's timeline, oldest first. */
export async function listActivity(db: Db, sessionId: string): Promise<ActivityRow[]> {
  const rows = await db
    .select()
    .from(agentActivity)
    .where(eq(agentActivity.sessionId, sessionId))
    .orderBy(desc(agentActivity.seq))
    .limit(LIST_LIMIT);
  return rows.reverse();
}

/** The visitor session a payment intent belongs to, for events seen on the S2S API. */
export async function sessionOfIntent(db: Db, intentId: string): Promise<string | null> {
  const [found] = await db
    .select({ sessionId: groups.sessionId })
    .from(paymentIntents)
    .innerJoin(groups, eq(groups.id, paymentIntents.groupId))
    .where(eq(paymentIntents.id, intentId));
  return found?.sessionId ?? null;
}

/** Records what reconciling an intent found: the bank's transfer and the updated debt, each once. */
export async function recordReconcile(
  db: Db,
  sessionId: string,
  intentId: string,
  status: "paid" | "unpaid" | "unknown",
): Promise<void> {
  if (status !== "paid") {
    await recordActivity(db, sessionId, {
      actor: "code",
      step: "Checked the payment with Tessel Bank",
      outcome: status === "unpaid" ? "No payment yet, nothing recorded" : "Could not verify, nothing recorded",
      ref: intentId,
    });
    return;
  }
  const [settled] = await db
    .select({ transferRef: settlements.transferRef })
    .from(settlements)
    .where(eq(settlements.intentId, intentId));
  const transferRef = settled?.transferRef;
  await recordActivity(db, sessionId, {
    actor: "bank",
    step: "Tessel Bank posted the transfer",
    authorizedBy: "You, in Tessel Bank's window",
    outcome: "Paid",
    ref: transferRef,
    dedupeKey: `authorized:${intentId}`,
  }, {
    actor: "code",
    step: "Reconciled the payment and updated the debt",
    outcome: "Verified with Tessel Bank (S2S)",
    ref: intentId,
    dedupeKey: `reconciled:${intentId}`,
  });
}
