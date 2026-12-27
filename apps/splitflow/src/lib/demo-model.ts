import { z } from "zod";

/**
 * The model behind the keyless demo: fixed rules instead of an AI. The agent runtime calls it like
 * any other model, once per agent step, so the published networks, tools, consent card and
 * confirmations all run as usual. It only picks the next tool or words the last result, and copies
 * every amount from the tool results. It knows each agent by the tools the request offers.
 */

const Message = z.object({
  role: z.enum(["system", "user", "assistant", "tool"]),
  content: z.string().nullish(),
  name: z.string().optional(),
});
export const DemoRequest = z.object({
  messages: z.array(Message).min(1).max(100),
  tools: z.array(z.object({ function: z.object({ name: z.string() }) })).max(20).default([]),
});
type DemoRequest = z.infer<typeof DemoRequest>;

export interface ToolCall {
  name: string;
  args: Record<string, unknown>;
}
export type DemoReply = { text: string } | { calls: ToolCall[] };

/** What an agent sees: the request, the chat before it, and the results of the tools it called for it. */
interface Turn {
  request: string;
  earlier: string[];
  results: { tool: string; content: string }[];
}

export const DEMO_LABEL = "(Scripted demo reply, not an AI model.)";
const OWN_KEY = "Add your own key in AI model settings to ask a real model anything else.";

const say = (text: string): DemoReply => ({ text });
const labelled = (text: string): DemoReply => ({ text: `${text}\n\n${DEMO_LABEL}` });
const call = (name: string, args: Record<string, unknown> = {}): DemoReply => ({ calls: [{ name, args }] });

const AGENTS: Record<string, (turn: Turn) => DemoReply> = {
  website_get_my_debts: splitflowAssistant,
  website_plan_payment: settlementPlanner,
  website_import_expense: expenseImporter,
  website_get_demo_balance: openbankAssistant,
  website_authorize_transfer: openbankPayments,
  website_get_demo_receipt: openreceiptsAssistant,
  website_propose_match: openreceiptsMatcher,
};

export function demoReply({ messages, tools }: DemoRequest): DemoReply {
  const asked = messages.map((m) => m.role).lastIndexOf("user");
  const turn: Turn = {
    request: messages[asked]?.content ?? "",
    earlier: messages.slice(0, Math.max(asked, 0)).filter((m) => m.role === "assistant").map((m) => m.content ?? ""),
    results: messages.slice(asked + 1).filter((m) => m.role === "tool").map((m) => ({ tool: m.name ?? "", content: m.content ?? "" })),
  };
  const agent = tools.map((t) => AGENTS[t.function.name]).find(Boolean);
  return agent ? agent(turn) : labelled(`The scripted demo does not cover this agent. ${OWN_KEY}`);
}

// Tool results

const Debts = z.object({
  member: z.string(),
  groups: z.array(z.object({ id: z.string(), name: z.string() })),
  debts: z.array(z.object({ groupId: z.string(), groupName: z.string(), payToName: z.string(), debt: z.string() })),
  plan: z.object({ summary: z.string(), bankRequest: z.string() }).nullable(),
});
const Balance = z.object({ balance: z.string(), balanceCents: z.int(), snapshotId: z.string() });
const Transactions = z.object({
  transactions: z.array(z.object({ id: z.string(), date: z.string(), description: z.string(), amount: z.string(), amountCents: z.int() })),
});
const Plan = z.object({ summary: z.string() });
const Schedule = z.object({ summary: z.string() });
const Import = z.object({
  status: z.enum(["imported", "duplicate"]),
  expense: z.object({ description: z.string(), amount: z.string() }).optional(),
});
const ReceiptSplit = z.object({
  total: z.string(),
  paidBy: z.string(),
  shares: z.array(z.object({ member: z.string(), share: z.string() })),
});
const Transfer = z.object({ transferId: z.string(), amount: z.string(), balanceAfter: z.string() });
const ReceiptLines = z.object({
  receipt: z.object({
    merchant: z.string(),
    purchasedAt: z.string(),
    lines: z.array(z.object({ lineId: z.string(), description: z.string(), quantity: z.int(), lineTotal: z.string(), lineTotalCents: z.int() })),
    total: z.string(),
  }),
});
const Match = z.object({ match: z.object({ matchId: z.string(), confidence: z.string() }) });

const Receipt = z.object({ status: z.string(), result: z.unknown() });
const Refusal = z.object({ ok: z.literal(false), reason: z.string() });

type Outcome<T> = { ok: true; value: T } | { ok: false; reason: string };

/** Reads a website_* receipt: its result when the action ran, or why it did not. */
function readReceipt<T>(content: string, schema: z.ZodType<T>): Outcome<T> {
  const receipt = Receipt.safeParse(parseJson(content));
  if (!receipt.success) return { ok: false, reason: `The site could not do that: ${content}` };
  const { status, result } = receipt.data;
  if (status === "cancelled") return { ok: false, reason: "You declined, so nothing happened." };
  if (status !== "succeeded") return { ok: false, reason: "The result is unknown. Check the page before trying again." };
  const refusal = Refusal.safeParse(result);
  if (refusal.success) return { ok: false, reason: refusal.data.reason };
  const value = schema.safeParse(result);
  return value.success ? { ok: true, value: value.data } : { ok: false, reason: "The site's answer could not be read." };
}

function parseJson(text: string): unknown {
  try {
    return JSON.parse(text);
  } catch {
    return null;
  }
}

/** An agent's or partner's reply arrives in the runtime's envelope, { text, presentation, ... }. */
const AgentReply = z.object({ cruse: z.literal(1), text: z.string() });

function resultOf(turn: Turn, tool: string): string | undefined {
  const content = turn.results.find((r) => r.tool === tool)?.content;
  if (content === undefined) return undefined;
  const reply = AgentReply.safeParse(parseJson(content));
  return reply.success ? reply.data.text : content;
}

const withoutLabel = (text: string) => text.replaceAll(DEMO_LABEL, "").trim();
const noAnswer = (reply: string) => /^(The user declined|Skipped|Error)/.test(reply) || reply.trim() === "";

// SplitFlow's agents

const BALANCE_REQUEST = "What is the demo account balance in cents?";
const PAYMENTS_REQUEST = "List the demo account's card payments with transaction ids and amounts in cents.";
const TRANSACTION_ID = /\btx_[\w-]+/g;
const RECEIPT_ID = /\brcp_[\w-]+/;

function splitflowAssistant(turn: Turn): DemoReply {
  const request = turn.request.toLowerCase();
  if (/\b(lend|loan|borrow|invest|advice)/.test(request)) {
    return labelled("SplitFlow cannot lend money or give financial advice. I can show what you owe, import OpenBank card payments and pay a debt through OpenBank.");
  }

  const read = resultOf(turn, "website_get_my_debts");
  if (read === undefined) return call("website_get_my_debts");
  const state = readReceipt(read, Debts);
  if (!state.ok) return labelled(state.reason);

  if (/\breceipt\b/.test(request)) return splitReceipt(turn, state.value);
  if (/\binstalments?\b/.test(request)) return spreadDebt(turn, state.value);
  if (/\bimport/.test(request)) return importPayments(turn, state.value);
  if (/\bplanned payment|send .*to openbank/.test(request)) return payPlan(turn, state.value);
  if (/\b(plan|pay|settle)\b/.test(request)) return planPayment(turn, state.value);
  if (/\b(owe|debts?|balances?|groups?)\b/.test(request)) return labelled(describeDebts(state.value));
  return labelled(`This demo follows a script. Try "What do I owe?", "Plan my payment with OpenBank, keeping 30 euros in the bank" or "Import my OpenBank card payments". ${OWN_KEY}`);
}

type State = z.infer<typeof Debts>;

function describeDebts({ debts }: State): string {
  if (debts.length === 0) return "You owe nothing in your groups. This is synthetic demo data.";
  const lines = debts.map((d) => `- **${d.groupName}**: you owe ${d.payToName} ${d.debt}`);
  return `${lines.join("\n")}\n\nThis is synthetic demo data. I can plan a payment through OpenBank that keeps a minimum balance.`;
}

/** The group the visitor named, or else the first one where they owe something. */
function chosenGroup(turn: Turn, { groups, debts }: State): string | undefined {
  const request = turn.request.toLowerCase();
  const named = groups.find((g) => request.includes(g.name.toLowerCase()));
  return named?.id ?? debts[0]?.groupId ?? groups[0]?.id;
}

function planPayment(turn: Turn, state: State): DemoReply {
  const planned = resultOf(turn, "splitflow_settlement_planner");
  if (planned !== undefined) return labelled(planned);

  const groupId = chosenGroup(turn, state);
  if (!state.debts.some((d) => d.groupId === groupId)) return labelled("You owe nothing there, so there is nothing to plan.");

  const bank = resultOf(turn, "openbank");
  if (bank === undefined) return call("openbank", { request: BALANCE_REQUEST });
  const balanceCents = /(\d+) cents/.exec(bank)?.[1];
  if (noAnswer(bank) || !balanceCents) return labelled("OpenBank did not give a balance, so nothing was planned.");
  return call("splitflow_settlement_planner", {
    request: `Group id: ${groupId}. Bank balance: ${balanceCents} cents. Reserve: ${reserveCents(turn.request)} cents.`,
  });
}

/** Where a request names the reserve: after "keep", "leave" or "reserve", or else as an amount in euros. */
const RESERVE = [
  /\b(?:keep|leav|reserv)\D*(\d+)(?:[.,](\d{1,2}))?/i,
  /€\s*(\d+)(?:[.,](\d{1,2}))?/,
  /(\d+)(?:[.,](\d{1,2}))?\s*(?:€|euros?\b|eur\b)/i,
];
const THOUSANDS_SEPARATOR = /(?<=\d)[.,](?=\d{3}(?!\d))/g;

/** The reserve the visitor typed, in cents. 0 when they gave none. */
function reserveCents(request: string): number {
  const text = request.replace(THOUSANDS_SEPARATOR, "");
  const typed = RESERVE.map((pattern) => pattern.exec(text)).find(Boolean);
  if (!typed) return 0;
  const [, euros, cents = ""] = typed;
  return Number(euros) * 100 + Number(cents.padEnd(2, "0"));
}

function payPlan(turn: Turn, { plan }: State): DemoReply {
  if (!plan) return labelled('There is no payment plan yet. Ask me "Plan my payment with OpenBank, keeping 30 euros in the bank" first.');
  const bank = resultOf(turn, "openbank");
  if (bank === undefined) return call("openbank", { request: plan.bankRequest });
  if (noAnswer(bank)) return labelled("OpenBank was not asked or did not answer, so nothing was paid.");
  return labelled(`OpenBank says: ${withoutLabel(bank)}`);
}

function importPayments(turn: Turn, state: State): DemoReply {
  const imported = resultOf(turn, "splitflow_expenses");
  if (imported !== undefined) return labelled(imported);

  const chosen = chosenTransactions(turn);
  if (chosen.length > 0) {
    return call("splitflow_expenses", { request: `Group id: ${chosenGroup(turn, state)}. Transaction ids: ${chosen.join(", ")}.` });
  }
  const bank = resultOf(turn, "openbank");
  if (bank === undefined) return call("openbank", { request: PAYMENTS_REQUEST });
  if (noAnswer(bank)) return labelled("OpenBank did not list any card payments, so nothing was imported.");
  return labelled(`OpenBank says:\n\n${withoutLabel(bank)}\n\nWhich ones should I import? Say "Import all of them", or "Import" and a name from the list.`);
}

/** The transaction ids in the request, or those it picks from the list shown last, by name or with "all". */
function chosenTransactions({ request, earlier }: Turn): string[] {
  const typed = request.match(TRANSACTION_ID);
  if (typed) return typed;
  const words = request.toLowerCase().match(/[a-z]{4,}/g) ?? [];
  const all = /\b(all|both)\b/i.test(request);
  const listed = earlier.filter((text) => text.search(TRANSACTION_ID) >= 0).at(-1)?.split("\n") ?? [];
  return listed
    .filter((line) => all || words.some((word) => line.toLowerCase().includes(word)))
    .flatMap((line) => line.match(TRANSACTION_ID) ?? []);
}

/** Instalments of what is left: the number the visitor typed (2 by default), monthly unless they say weekly. */
function spreadDebt(turn: Turn, state: State): DemoReply {
  const proposed = resultOf(turn, "splitflow_settlement_planner");
  if (proposed !== undefined) return labelled(proposed);
  const instalments = Number(/(\d+)\s+(?:\w+\s+)?instalments/i.exec(turn.request)?.[1] ?? 2);
  const intervalDays = /\bweekly\b/i.test(turn.request) ? 7 : 30;
  return call("splitflow_settlement_planner", {
    request: `Group id: ${chosenGroup(turn, state)}. Instalments: ${instalments}. Interval: ${intervalDays} days.`,
  });
}

function settlementPlanner(turn: Turn): DemoReply {
  const spread = /Group id: (\S+)\. Instalments: (\d+)\. Interval: (\d+) days/.exec(turn.request);
  if (spread) return proposeSchedule(turn, spread[1]!, Number(spread[2]), Number(spread[3]));
  const planned = resultOf(turn, "website_plan_payment");
  if (planned !== undefined) {
    const plan = readReceipt(planned, Plan);
    return say(plan.ok ? `${plan.value.summary} The plan expires in 5 minutes. Ask me to pay the planned payment to continue in OpenBank.` : plan.reason);
  }
  const [, groupId, balance, reserve] = /Group id: (\S+)\. Bank balance: (\d+) cents\. Reserve: (\d+) cents/.exec(turn.request) ?? [];
  if (!groupId) return say("The group id, the bank balance or the reserve is missing, so nothing was planned.");
  return call("website_plan_payment", { groupId, bankBalanceCents: Number(balance), reserveCents: Number(reserve) });
}

function splitReceipt(turn: Turn, state: State): DemoReply {
  const split = resultOf(turn, "splitflow_expenses");
  if (split !== undefined) return labelled(split);
  const receiptId = RECEIPT_ID.exec(turn.request)?.[0];
  if (!receiptId) return labelled("Name the OpenReceipts receipt to split, such as rcp_rome-trattoria.");
  return call("splitflow_expenses", { request: `Group id: ${chosenGroup(turn, state)}. Receipt id: ${receiptId}. Payer id: ${state.member}.` });
}

function proposeSchedule(turn: Turn, groupId: string, instalments: number, intervalDays: number): DemoReply {
  const proposed = resultOf(turn, "website_propose_schedule");
  if (proposed === undefined) return call("website_propose_schedule", { groupId, instalments, intervalDays });
  const schedule = readReceipt(proposed, Schedule);
  return say(schedule.ok ? `${schedule.value.summary} It is only a proposal: nobody has accepted it and nothing is saved.` : schedule.reason);
}

function expenseImporter(turn: Turn): DemoReply {
  const receiptId = RECEIPT_ID.exec(turn.request)?.[0];
  if (receiptId) return proposeReceiptSplit(turn, receiptId);
  const ids = turn.request.match(TRANSACTION_ID) ?? [];
  const groupId = /Group id: (\S+)\./.exec(turn.request)?.[1];
  if (!groupId || ids.length === 0) return say("The group id or the transaction ids are missing, so nothing was imported.");
  if (turn.results.length === 0) {
    return { calls: ids.map((transactionId) => ({ name: "website_import_expense", args: { groupId, transactionId } })) };
  }
  return say(turn.results.map(({ content }, index) => `- ${describeImport(ids[index]!, content)}`).join("\n"));
}

/** The scripted demo splits every line between everyone; the visitor changes who shared what on the page. */
function proposeReceiptSplit(turn: Turn, receiptId: string): DemoReply {
  const shown = resultOf(turn, "website_propose_receipt_split");
  if (shown !== undefined) {
    const split = readReceipt(shown, ReceiptSplit);
    if (!split.ok) return say(split.reason);
    const shares = split.value.shares.map((s) => `- ${s.member}: ${s.share}`).join("\n");
    return say(`Receipt ${receiptId}, ${split.value.total} paid by ${split.value.paidBy}, split between everyone:\n${shares}\n\nIt is a draft on the group page: untick who did not share a line, then press Add expense.`);
  }
  const [, groupId, payerId] = /Group id: (\S+)\. Receipt id: \S+\. Payer id: (\S+)\./.exec(turn.request) ?? [];
  if (!groupId) return say("The group id or the payer is missing, so nothing was shown.");
  return call("website_propose_receipt_split", { groupId, receiptId, payerId });
}

function describeImport(id: string, content: string): string {
  const result = readReceipt(content, Import);
  if (!result.ok) return `${id}: ${result.reason}`;
  if (result.value.status === "duplicate") return `${id}: already imported, nothing changed.`;
  const { expense } = result.value;
  return expense ? `Imported ${expense.description}, ${expense.amount}.` : `Imported ${id}.`;
}

// OpenBank's agents

function openbankAssistant(turn: Turn): DemoReply {
  const paid = resultOf(turn, "openbank_payments");
  if (paid !== undefined) return labelled(paid);
  const intentId = /\bpi_[\w-]+/.exec(turn.request)?.[0];
  if (intentId) return call("openbank_payments", { request: intentId });

  const request = turn.request.toLowerCase();
  if (/card payment|transaction/.test(request)) return listTransactions(turn);
  if (/balance/.test(request)) return readBalance(turn);
  if (/\bpay/.test(request)) return labelled("The payment intent id is missing. Plan the payment in SplitFlow first.");
  return labelled(`OpenBank's demo reads the synthetic balance and card payments and pays SplitFlow payment intents. It has no loans or other products. ${OWN_KEY}`);
}

function readBalance(turn: Turn): DemoReply {
  const read = resultOf(turn, "website_get_demo_balance");
  if (read === undefined) return call("website_get_demo_balance");
  const balance = readReceipt(read, Balance);
  return labelled(balance.ok
    ? `The synthetic demo account holds ${balance.value.balance} (${balance.value.balanceCents} cents), snapshot ${balance.value.snapshotId}.`
    : balance.reason);
}

function listTransactions(turn: Turn): DemoReply {
  const read = resultOf(turn, "website_list_transactions");
  if (read === undefined) return call("website_list_transactions");
  const list = readReceipt(read, Transactions);
  if (!list.ok) return labelled(list.reason);
  const lines = list.value.transactions.map((t) => `- ${t.description}, ${t.date}: ${t.amount} (${t.amountCents} cents), ${t.id}`);
  return labelled(lines.length > 0 ? `Synthetic card payments:\n${lines.join("\n")}` : "The synthetic demo account has no card payments.");
}

function openbankPayments(turn: Turn): DemoReply {
  const paid = resultOf(turn, "website_authorize_transfer");
  if (paid !== undefined) {
    const transfer = readReceipt(paid, Transfer);
    return say(transfer.ok
      ? `Paid ${transfer.value.amount} of synthetic money, transfer ${transfer.value.transferId}. Balance after: ${transfer.value.balanceAfter}.`
      : transfer.reason);
  }
  const intentId = /\bpi_[\w-]+/.exec(turn.request)?.[0];
  return intentId ? call("website_authorize_transfer", { intentId }) : say("The payment intent id is missing, so nothing was paid.");
}

// OpenReceipts' agents

function openreceiptsAssistant(turn: Turn): DemoReply {
  const matched = resultOf(turn, "openreceipts_matcher");
  if (matched !== undefined) return labelled(matched);
  const receiptId = RECEIPT_ID.exec(turn.request)?.[0];
  const txId = turn.request.match(TRANSACTION_ID)?.[0];
  if (receiptId && txId && /\bmatch/i.test(turn.request)) {
    return call("openreceipts_matcher", { request: `Receipt id: ${receiptId}. Card payment id: ${txId}.` });
  }
  if (!receiptId) {
    return labelled(`OpenReceipts' demo reads synthetic receipts by id, such as rcp_rome-trattoria, and matches one with an OpenBank card payment (tx_...). ${OWN_KEY}`);
  }
  const read = resultOf(turn, "website_get_demo_receipt");
  if (read === undefined) return call("website_get_demo_receipt", { receiptId });
  const result = readReceipt(read, ReceiptLines);
  if (!result.ok) return labelled(result.reason);
  const { merchant, purchasedAt, lines, total } = result.value.receipt;
  const rows = lines.map((l) => `- ${l.lineId}: ${l.quantity} × ${l.description}, ${l.lineTotal} (${l.lineTotalCents} cents)`);
  return labelled(`Synthetic receipt from ${merchant}, ${purchasedAt.slice(0, 10)}:\n${rows.join("\n")}\n\nTotal: ${total}.`);
}

function openreceiptsMatcher(turn: Turn): DemoReply {
  const saved = resultOf(turn, "website_propose_match");
  if (saved !== undefined) {
    const match = readReceipt(saved, Match);
    return say(match.ok
      ? `Saved suggested match ${match.value.match.matchId} with ${match.value.match.confidence} confidence. It is not a reconciliation: nothing was paid and no balance changed.`
      : match.reason);
  }
  const receiptId = RECEIPT_ID.exec(turn.request)?.[0];
  const bankTxId = turn.request.match(TRANSACTION_ID)?.[0];
  return receiptId && bankTxId
    ? call("website_propose_match", { receiptId, bankTxId })
    : say("The receipt id or the card payment id is missing, so nothing was saved.");
}
