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
  website_list_transactions: bankAssistant,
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
  groups: z.array(z.object({ id: z.string(), name: z.string() })),
  debts: z.array(z.object({ groupId: z.string(), groupName: z.string(), payToName: z.string(), debt: z.string(), debtCents: z.int() })),
  plan: z.object({ summary: z.string(), bankRequest: z.string(), expired: z.boolean() }).nullable(),
});
const GroupReport = z.object({
  name: z.string(),
  total: z.string(),
  members: z.array(z.object({ name: z.string(), isVisitor: z.boolean(), paid: z.string(), share: z.string(), position: z.string() })),
  expenses: z.array(z.object({ description: z.string(), amount: z.string(), paidBy: z.string() })),
});
const Balance = z.object({ balance: z.string(), balanceCents: z.int(), snapshotId: z.string() });
const Payable = z.object({ payable: z.string(), payableCents: z.int() });
const Transactions = z.object({
  transactions: z.array(z.object({ id: z.string(), date: z.string(), description: z.string(), amount: z.string(), amountCents: z.int() })),
});
const Plan = z.object({ summary: z.string() });
const Import = z.object({
  status: z.enum(["imported", "duplicate"]),
  expense: z.object({ description: z.string(), amount: z.string() }).optional(),
});
const Transfer = z.object({ transferId: z.string(), amount: z.string() });

/** A declined or failed action has no result. */
const Receipt = z.object({ status: z.string(), result: z.unknown().optional() });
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

const PAYMENTS_REQUEST = "List the demo account's card payments with transaction ids and amounts in cents.";
const TRANSACTION_ID = /\btx_[\w-]+/g;

function splitflowAssistant(turn: Turn): DemoReply {
  const request = turn.request.toLowerCase();
  if (/\b(lend|loan|borrow|invest|advice)/.test(request)) {
    return labelled("SplitFlow cannot lend money or give financial advice. I can show what you owe, import Tessel Bank card payments and pay a debt through Tessel Bank.");
  }

  const read = resultOf(turn, "website_get_my_debts");
  if (read === undefined) return call("website_get_my_debts");
  const state = readReceipt(read, Debts);
  if (!state.ok) return labelled(state.reason);

  if (/\bimport|card payments/.test(request)) return importPayments(turn, state.value);
  if (/\bplanned payment|send .*to tessel bank|exactly this request/.test(request)) return payPlan(turn, state.value);
  if (/\b(plan|pay|settle)\b/.test(request)) return planPayment(turn, state.value);
  if (/\b(why|explain|who paid|expenses?)\b/.test(request)) return explainGroup(turn, state.value);
  if (/\b(owe|debts?|balances?|groups?)\b/.test(request)) return labelled(describeDebts(state.value));
  return labelled(`This demo follows a script. Try "What do I owe?", "Plan my payment with Tessel Bank, keeping 30 euros in the bank" or "Import my Tessel Bank card payments". ${OWN_KEY}`);
}

type State = z.infer<typeof Debts>;

function describeDebts({ debts }: State): string {
  if (debts.length === 0) return "You owe nothing in your groups. This is synthetic demo data.";
  const lines = debts.map((d) => `- **${d.groupName}**: you owe ${d.payToName} ${d.debt}`);
  return `${lines.join("\n")}\n\nThis is synthetic demo data. I can plan a payment through Tessel Bank that keeps a minimum balance.`;
}

function explainGroup(turn: Turn, state: State): DemoReply {
  const read = resultOf(turn, "website_get_group");
  if (read === undefined) return call("website_get_group", { groupId: chosenGroup(turn, state) });
  const group = readReceipt(read, GroupReport);
  if (!group.ok) return labelled(group.reason);
  const { name, total, members, expenses } = group.value;
  const lines = [
    `**${name}** spent ${total}:`,
    ...expenses.map((e) => `- ${e.description}: ${e.amount}, paid by ${e.paidBy}`),
    "\nWhere each member stands:",
    ...members.map((m) => `- ${m.isVisitor ? `${m.name} (you)` : m.name}: paid ${m.paid}, share ${m.share}, ${m.position}`),
  ];
  return labelled(`${lines.join("\n")}\n\nThis is synthetic demo data.`);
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
  const debt = state.debts.filter((d) => d.groupId === groupId).sort((a, b) => b.debtCents - a.debtCents)[0];
  if (!debt) return labelled("You owe nothing there, so there is nothing to plan.");

  const bank = resultOf(turn, "tesselbank");
  if (bank === undefined) {
    return call("tesselbank", { request: `How much of ${debt.debtCents} cents can be paid now, keeping ${reserveCents(turn.request)} cents?` });
  }
  if (noAnswer(bank) || !/\d cents/.test(bank)) return labelled("Tessel Bank did not say how much can be paid, so nothing was planned.");
  return call("splitflow_settlement_planner", { request: `Group id: ${groupId}.` });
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
  if (!plan) return labelled('There is no payment plan yet. Ask me "Plan my payment with Tessel Bank, keeping 30 euros in the bank" first.');
  if (plan.expired) return labelled("That payment plan has expired, so nothing was sent to Tessel Bank. Ask me to plan it again.");
  const bank = resultOf(turn, "tesselbank");
  if (bank === undefined) return call("tesselbank", { request: plan.bankRequest });
  if (noAnswer(bank)) return labelled("Tessel Bank was not asked or did not answer, so nothing was paid.");
  return labelled(`Tessel Bank says: ${withoutLabel(bank)}`);
}

function importPayments(turn: Turn, state: State): DemoReply {
  const imported = resultOf(turn, "splitflow_expenses");
  if (imported !== undefined) return labelled(imported);

  const chosen = chosenTransactions(turn);
  if (chosen.length > 0) {
    return call("splitflow_expenses", { request: `Group id: ${chosenGroup(turn, state)}. Transaction ids: ${chosen.join(", ")}.` });
  }
  const bank = resultOf(turn, "tesselbank");
  if (bank === undefined) return call("tesselbank", { request: PAYMENTS_REQUEST });
  if (noAnswer(bank)) return labelled("Tessel Bank did not list any card payments, so nothing was imported.");
  return labelled(`Tessel Bank says:\n\n${withoutLabel(bank)}\n\nWhich ones should I import? Say "Import all of them", or "Import" and a name from the list.`);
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

function settlementPlanner(turn: Turn): DemoReply {
  const planned = resultOf(turn, "website_plan_payment");
  if (planned !== undefined) {
    const plan = readReceipt(planned, Plan);
    return say(plan.ok ? `${plan.value.summary} The plan expires in 5 minutes. Ask me to pay the planned payment to continue in Tessel Bank.` : plan.reason);
  }
  const groupId = /Group id: (\S+)\./.exec(turn.request)?.[1];
  if (!groupId) return say("The group id is missing, so nothing was planned.");
  return call("website_plan_payment", { groupId });
}

function expenseImporter(turn: Turn): DemoReply {
  const ids = turn.request.match(TRANSACTION_ID) ?? [];
  const groupId = /Group id: (\S+)\./.exec(turn.request)?.[1];
  if (!groupId || ids.length === 0) return say("The group id or the transaction ids are missing, so nothing was imported.");
  if (turn.results.length === 0) {
    return { calls: ids.map((transactionId) => ({ name: "website_import_expense", args: { groupId, transactionId } })) };
  }
  return say(turn.results.map(({ content }, index) => `- ${describeImport(ids[index]!, content)}`).join("\n"));
}

function describeImport(id: string, content: string): string {
  const result = readReceipt(content, Import);
  if (!result.ok) return `${id}: ${result.reason}`;
  if (result.value.status === "duplicate") return `${id}: already imported, nothing changed.`;
  const { expense } = result.value;
  return expense ? `Imported ${expense.description}, ${expense.amount}.` : `Imported ${id}.`;
}

// Tessel Bank's agent

function bankAssistant(turn: Turn): DemoReply {
  const paid = resultOf(turn, "website_authorize_transfer");
  if (paid !== undefined) {
    const transfer = readReceipt(paid, Transfer);
    return labelled(transfer.ok
      ? `Paid ${transfer.value.amount} of synthetic money, transfer ${transfer.value.transferId}.`
      : transfer.reason);
  }
  const intentId = /\bpi_[\w-]+/.exec(turn.request)?.[0];
  if (intentId) return call("website_authorize_transfer", { intentId });

  const request = turn.request.toLowerCase();
  if (/card payment|transaction/.test(request)) return listTransactions(turn);
  const asked = /how much of (\d+) cents .*keeping (\d+) cents/.exec(request);
  if (asked) return readPayable(turn, Number(asked[1]), Number(asked[2]));
  if (/balance/.test(request)) return readBalance(turn);
  if (/\bpay/.test(request)) return labelled("The payment intent id is missing. Plan the payment in SplitFlow first.");
  return labelled(`Tessel Bank's demo reads the synthetic balance and card payments and pays SplitFlow payment intents. It has no loans or other products. ${OWN_KEY}`);
}

function readPayable(turn: Turn, amountCents: number, reserveCents: number): DemoReply {
  const read = resultOf(turn, "website_get_payable_amount");
  if (read === undefined) return call("website_get_payable_amount", { amountCents, reserveCents });
  const answer = readReceipt(read, Payable);
  return labelled(answer.ok ? `${answer.value.payable} (${answer.value.payableCents} cents) can be paid now.` : answer.reason);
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
