import { describe, expect, it } from "vitest";
import { DEMO_LABEL, demoReply } from "./demo-model";

const FRONT = ["website_get_my_debts", "splitflow_settlement_planner", "splitflow_expenses", "tesselbank"];
const receipt = (result: unknown, status = "succeeded") => JSON.stringify({ status, result });
const state = (plan: unknown = null) =>
  receipt({
    groups: [{ id: "rome", name: "Trip to Rome" }],
    debts: [{ groupId: "rome", groupName: "Trip to Rome", payToName: "Jorge", debt: "€120.00", debtCents: 12000 }],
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
  const PLAN = "Plan my payment for the Trip to Rome with Tessel Bank, keeping 30 euros in the bank.";

  it("reports debts with the tool's own amounts and the demo label", () => {
    expect(ask(FRONT, "What do I owe?")).toEqual({ calls: [{ name: "website_get_my_debts", args: {} }] });
    const reply = ask(FRONT, "What do I owe?", { website_get_my_debts: state() });
    expect(reply).toMatchObject({ text: expect.stringContaining("you owe Jorge €120.00") });
    expect(reply).toMatchObject({ text: expect.stringContaining(DEMO_LABEL) });
  });

  it("asks Tessel Bank how much of the debt can be paid with the reserve, without personal data, and then plans", () => {
    expect(ask(FRONT, PLAN, { website_get_my_debts: state() })).toEqual({
      calls: [{ name: "tesselbank", args: { request: "How much of 12000 cents can be paid now, keeping 3000 cents?" } }],
    });
    expect(ask(FRONT, PLAN, { website_get_my_debts: state(), tesselbank: JSON.stringify({ cruse: 1, text: "€50.00 (5000 cents) can be paid now." }) })).toEqual({
      calls: [{ name: "splitflow_settlement_planner", args: { request: "Group id: rome." } }],
    });
  });

  it.each([
    ["keeping 30 euros", 3000],
    ["keep at least €30.50", 3050],
    ["keeping 30", 3000],
    ["keeping 1,000 euros", 100000],
    ["pay €50 and leave €1.200,5", 120050],
    ["with a 30 euro reserve", 3000],
    ["with Tessel Bank", 0],
  ])("reads the reserve in \"%s\"", (words, cents) => {
    expect(ask(FRONT, `Plan my payment, ${words}`, { website_get_my_debts: state() })).toMatchObject({
      calls: [{ args: { request: expect.stringContaining(`keeping ${cents} cents?`) } }],
    });
  });

  it("plans nothing when the visitor declines to contact Tessel Bank", () => {
    const reply = ask(FRONT, PLAN, { website_get_my_debts: state(), tesselbank: "The user declined to contact bank.example." });
    expect(reply).toMatchObject({ text: expect.stringContaining("nothing was planned") });
  });

  it("sends the saved plan's bank request unchanged, and never pays without a plan", () => {
    const plan = { summary: "Pay Jorge €50.00 now.", bankRequest: "Pay SplitFlow payment intent pi_1.", expired: false };
    const pay = "Pay the planned payment with Tessel Bank.";
    expect(ask(FRONT, pay, { website_get_my_debts: state(plan) })).toEqual({ calls: [{ name: "tesselbank", args: { request: plan.bankRequest } }] });
    expect(ask(FRONT, pay, { website_get_my_debts: state({ ...plan, expired: true }) })).toMatchObject({ text: expect.stringContaining("expired") });
    expect(ask(FRONT, pay, { website_get_my_debts: state() })).toMatchObject({ text: expect.stringContaining("no payment plan yet") });
  });

  it("imports only the card payments the visitor picks from the list", () => {
    const list = "- Taxi, airport to hotel: €54.00 (5400 cents), tx_taxi\n- Supermarket: €18.00 (1800 cents), tx_food";
    const results = { website_get_my_debts: state() };
    expect(ask(FRONT, "Import my Tessel Bank card payments into the Trip to Rome.", results, [list])).toMatchObject({ calls: [{ name: "tesselbank" }] });
    expect(ask(FRONT, "Import the taxi", results, [list])).toEqual({
      calls: [{ name: "splitflow_expenses", args: { request: "Group id: rome. Transaction ids: tx_taxi." } }],
    });
    expect(ask(FRONT, "Import all of them", results, [list])).toMatchObject({
      calls: [{ args: { request: "Group id: rome. Transaction ids: tx_taxi, tx_food." } }],
    });
  });

  it("refuses loans", () => {
    expect(ask(FRONT, "Can you lend me money?")).toMatchObject({ text: expect.stringContaining("cannot lend money") });
  });
});

describe("the other agents", () => {
  it("passes the planner's group, and no amount, to the site's action and reports a refusal", () => {
    const request = "Group id: rome.";
    expect(ask(["website_plan_payment"], request)).toEqual({
      calls: [{ name: "website_plan_payment", args: { groupId: "rome" } }],
    });
    expect(ask(["website_plan_payment"], request, { website_plan_payment: receipt({ ok: false, reason: "Nothing to pay." }) })).toEqual({ text: "Nothing to pay." });
  });

  it("says how much can be paid, reads the balance for the bank's own visitor and pays an intent at Tessel Bank", () => {
    const front = ["website_get_demo_balance", "website_list_transactions", "website_authorize_transfer"];
    const question = "How much of 12000 cents can be paid now, keeping 3000 cents?";
    expect(ask(front, question)).toEqual({ calls: [{ name: "website_get_payable_amount", args: { amountCents: 12000, reserveCents: 3000 } }] });
    const payable = receipt({ payable: "€50.00", payableCents: 5000, reserveCents: 3000 });
    expect(ask(front, question, { website_get_payable_amount: payable })).toMatchObject({ text: expect.stringContaining("€50.00 (5000 cents) can be paid now.") });
    const balance = receipt({ balance: "€80.00", balanceCents: 8000, snapshotId: "snap_1" });
    expect(ask(front, "What is the demo account balance in cents?", { website_get_demo_balance: balance })).toMatchObject({
      text: expect.stringContaining("€80.00 (8000 cents)"),
    });
    expect(ask(front, "Pay SplitFlow payment intent pi_1.")).toEqual({ calls: [{ name: "website_authorize_transfer", args: { intentId: "pi_1" } }] });
  });

  it("never retries or claims success when an action was cancelled or its outcome is unknown", () => {
    const pay = (status: string) => ask(["website_list_transactions", "website_authorize_transfer"], "pi_1", { website_authorize_transfer: receipt(null, status) });
    expect(pay("cancelled")).toMatchObject({ text: expect.stringContaining("nothing happened") });
    expect(pay("unknown")).toMatchObject({ text: expect.stringContaining("Check the page") });
  });
});
