import { describe, expect, it } from "vitest";
import { DEMO_LABEL, demoReply } from "./demo-model";

const FRONT = ["website_get_my_debts", "splitflow_settlement_planner", "splitflow_expenses", "openbank"];
const receipt = (result: unknown, status = "succeeded") => JSON.stringify({ status, result });
const state = (plan: unknown = null) =>
  receipt({
    member: "mario",
    groups: [{ id: "rome", name: "Trip to Rome" }],
    debts: [{ groupId: "rome", groupName: "Trip to Rome", payToName: "Jorge", debt: "€120.00" }],
    plan,
  });

function ask(tools: string[], request: string, results: Record<string, string> = {}, earlier: string[] = []) {
  return demoReply({
    messages: [
      ...earlier.map((content) => ({ role: "assistant" as const, content })),
      { role: "user", content: request },
      ...Object.entries(results).map(([name, content]) => ({ role: "tool" as const, name, content })),
    ],
    tools: tools.map((name) => ({ function: { name } })),
  });
}

describe("SplitFlow's assistant", () => {
  const PLAN = "Plan my payment for the Trip to Rome with OpenBank, keeping 30 euros in the bank.";

  it("reports debts with the tool's own amounts and the demo label", () => {
    expect(ask(FRONT, "What do I owe?")).toEqual({ calls: [{ name: "website_get_my_debts", args: {} }] });
    const reply = ask(FRONT, "What do I owe?", { website_get_my_debts: state() });
    expect(reply).toMatchObject({ text: expect.stringContaining("you owe Jorge €120.00") });
    expect(reply).toMatchObject({ text: expect.stringContaining(DEMO_LABEL) });
  });

  it("plans with OpenBank's balance and the visitor's reserve, asking the bank without personal data", () => {
    expect(ask(FRONT, PLAN, { website_get_my_debts: state() })).toEqual({
      calls: [{ name: "openbank", args: { request: "What is the demo account balance in cents?" } }],
    });
    expect(ask(FRONT, PLAN, { website_get_my_debts: state(), openbank: JSON.stringify({ cruse: 1, text: "It holds €80.00 (8000 cents)." }) })).toEqual({
      calls: [{ name: "splitflow_settlement_planner", args: { request: "Group id: rome. Bank balance: 8000 cents. Reserve: 3000 cents." } }],
    });
  });

  it.each([
    ["keeping 30 euros", 3000],
    ["keep at least €30.50", 3050],
    ["keeping 30", 3000],
    ["keeping 1,000 euros", 100000],
    ["pay €50 and leave €1.200,5", 120050],
    ["with a 30 euro reserve", 3000],
    ["with OpenBank", 0],
  ])("reads the reserve in \"%s\"", (words, cents) => {
    const results = { website_get_my_debts: state(), openbank: "It holds 8000 cents." };
    expect(ask(FRONT, `Plan my payment, ${words}`, results)).toMatchObject({
      calls: [{ args: { request: expect.stringContaining(`Reserve: ${cents} cents.`) } }],
    });
  });

  it("plans nothing when the visitor declines to contact OpenBank", () => {
    const reply = ask(FRONT, PLAN, { website_get_my_debts: state(), openbank: "The user declined to contact openbank.example." });
    expect(reply).toMatchObject({ text: expect.stringContaining("nothing was planned") });
  });

  it("sends the saved plan's bank request unchanged, and never pays without a plan", () => {
    const plan = { summary: "Pay Jorge €50.00 now.", bankRequest: "Pay SplitFlow payment intent pi_1." };
    const pay = "Pay the planned payment with OpenBank.";
    expect(ask(FRONT, pay, { website_get_my_debts: state(plan) })).toEqual({ calls: [{ name: "openbank", args: { request: plan.bankRequest } }] });
    expect(ask(FRONT, pay, { website_get_my_debts: state() })).toMatchObject({ text: expect.stringContaining("no payment plan yet") });
  });

  it("imports only the card payments the visitor picks from the list", () => {
    const list = "- Taxi, airport to hotel: €54.00 (5400 cents), tx_taxi\n- Supermarket: €18.00 (1800 cents), tx_food";
    const results = { website_get_my_debts: state() };
    expect(ask(FRONT, "Import my OpenBank card payments into the Trip to Rome.", results, [list])).toMatchObject({ calls: [{ name: "openbank" }] });
    expect(ask(FRONT, "Import the taxi", results, [list])).toEqual({
      calls: [{ name: "splitflow_expenses", args: { request: "Group id: rome. Transaction ids: tx_taxi." } }],
    });
    expect(ask(FRONT, "Import all of them", results, [list])).toMatchObject({
      calls: [{ args: { request: "Group id: rome. Transaction ids: tx_taxi, tx_food." } }],
    });
  });

  it("shows a receipt split between everyone, paid by the visitor", () => {
    const request = "Split OpenReceipts receipt rcp_rome-trattoria by item in the group Trip to Rome (id rome). I paid it.";
    const asked = "Group id: rome. Receipt id: rcp_rome-trattoria. Payer id: mario.";
    expect(ask(FRONT, request, { website_get_my_debts: state() })).toEqual({ calls: [{ name: "splitflow_expenses", args: { request: asked } }] });
    const tools = ["website_import_expense", "website_propose_receipt_split"];
    expect(ask(tools, asked)).toEqual({
      calls: [{ name: "website_propose_receipt_split", args: { groupId: "rome", receiptId: "rcp_rome-trattoria", payerId: "mario" } }],
    });
    const shown = receipt({ ok: true, total: "€97.50", paidBy: "Mario", shares: [{ member: "Mario", share: "€32.50" }] });
    expect(ask(tools, asked, { website_propose_receipt_split: shown })).toMatchObject({ text: expect.stringContaining("- Mario: €32.50") });
  });

  it("proposes instalments for what is left, with the page's own amounts", () => {
    const request = "Propose paying what is left in Trip to Rome (id rome) in 3 monthly instalments.";
    const asked = "Group id: rome. Instalments: 3. Interval: 30 days.";
    expect(ask(FRONT, request, { website_get_my_debts: state() })).toEqual({ calls: [{ name: "splitflow_settlement_planner", args: { request: asked } }] });
    const tools = ["website_plan_payment", "website_propose_schedule"];
    expect(ask(tools, asked)).toEqual({ calls: [{ name: "website_propose_schedule", args: { groupId: "rome", instalments: 3, intervalDays: 30 } }] });
    const proposed = receipt({ ok: true, summary: "3 instalments of €40.00 to Jorge." });
    expect(ask(tools, asked, { website_propose_schedule: proposed })).toMatchObject({ text: expect.stringContaining("3 instalments of €40.00") });
  });

  it("refuses loans", () => {
    expect(ask(FRONT, "Can you lend me money?")).toMatchObject({ text: expect.stringContaining("cannot lend money") });
  });
});

describe("the other agents", () => {
  it("passes the planner's numbers to the site's action and reports a refusal", () => {
    const request = "Group id: rome. Bank balance: 8000 cents. Reserve: 3000 cents.";
    expect(ask(["website_plan_payment"], request)).toEqual({
      calls: [{ name: "website_plan_payment", args: { groupId: "rome", bankBalanceCents: 8000, reserveCents: 3000 } }],
    });
    expect(ask(["website_plan_payment"], request, { website_plan_payment: receipt({ ok: false, reason: "Nothing to pay." }) })).toEqual({ text: "Nothing to pay." });
  });

  it("reads the balance and pays an intent at OpenBank", () => {
    const front = ["website_get_demo_balance", "website_list_transactions", "openbank_payments"];
    const balance = receipt({ balance: "€80.00", balanceCents: 8000, snapshotId: "snap_1" });
    expect(ask(front, "What is the demo account balance in cents?", { website_get_demo_balance: balance })).toMatchObject({
      text: expect.stringContaining("€80.00 (8000 cents)"),
    });
    expect(ask(front, "Pay SplitFlow payment intent pi_1.")).toEqual({ calls: [{ name: "openbank_payments", args: { request: "pi_1" } }] });
    expect(ask(["website_authorize_transfer"], "pi_1")).toEqual({ calls: [{ name: "website_authorize_transfer", args: { intentId: "pi_1" } }] });
  });

  it("reads a receipt's lines and saves a match at OpenReceipts", () => {
    const front = ["website_get_demo_receipt", "openreceipts_matcher"];
    expect(ask(front, "What is on receipt rcp_rome-taxi?")).toEqual({ calls: [{ name: "website_get_demo_receipt", args: { receiptId: "rcp_rome-taxi" } }] });
    const read = receipt({
      ok: true,
      receipt: {
        merchant: "Taxi Roma",
        purchasedAt: "2026-12-06T10:00:00+01:00",
        lines: [{ lineId: "l1", description: "Ride", quantity: 1, lineTotal: "€50.00", lineTotalCents: 5000 }],
        total: "€50.00",
      },
    });
    expect(ask(front, "What is on receipt rcp_rome-taxi?", { website_get_demo_receipt: read })).toMatchObject({
      text: expect.stringContaining("l1: 1 × Ride, €50.00 (5000 cents)"),
    });
    expect(ask(front, "Match receipt rcp_rome-taxi with tx_9.")).toEqual({
      calls: [{ name: "openreceipts_matcher", args: { request: "Receipt id: rcp_rome-taxi. Card payment id: tx_9." } }],
    });
    expect(ask(["website_propose_match"], "Receipt id: rcp_rome-taxi. Card payment id: tx_9.")).toEqual({
      calls: [{ name: "website_propose_match", args: { receiptId: "rcp_rome-taxi", bankTxId: "tx_9" } }],
    });
    const saved = receipt({ ok: true, match: { matchId: "m_1", confidence: "high" } });
    expect(ask(["website_propose_match"], "Receipt id: rcp_rome-taxi. Card payment id: tx_9.", { website_propose_match: saved })).toMatchObject({
      text: expect.stringContaining("m_1 with high confidence"),
    });
  });

  it("never retries or claims success when an action was cancelled or its outcome is unknown", () => {
    const pay = (status: string) => ask(["website_authorize_transfer"], "pi_1", { website_authorize_transfer: receipt(null, status) });
    expect(pay("cancelled")).toMatchObject({ text: expect.stringContaining("nothing happened") });
    expect(pay("unknown")).toMatchObject({ text: expect.stringContaining("Check the page") });
  });
});
