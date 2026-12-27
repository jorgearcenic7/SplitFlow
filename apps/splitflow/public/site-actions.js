// Registers SplitFlow's page actions with the agent runtime ("actions.module" in the
// manifest). The rules live in the React app (src/lib/settlement.ts), which publishes them
// as window.splitflowPage; this file only describes them to the agents.

const MAX_CENTS = 10_000_000;
const OPENBANK_URL = "http://127.0.0.1:3001";

const GROUP_ID = { type: "string", minLength: 1, maxLength: 40, description: "Group id from website_get_my_debts, such as \"rome\"." };

function page() {
  const current = globalThis.splitflowPage;
  if (!current) throw new Error("The SplitFlow page has not loaded yet.");
  return current;
}

export function registerActions(actions) {
  actions.register({
    name: "get_my_debts",
    description: "Read the visitor's SplitFlow groups (id, name and \"you\": what they owe or are owed there), each debt (group id, who to pay, amount), their saved payment plan with validUntil (the visitor's local time) and whether it has expired, and Tessel Bank's link. Changes nothing. Call it first for any question about debts, money owed to the visitor, planning or paying, again in each turn: the visitor can also use the page. For why they owe it, call website_get_group next.",
    effect: "read",
    inputSchema: { type: "object", properties: {}, additionalProperties: false },
    execute: async () => ({ ...(await page().getState()), openBankUrl: OPENBANK_URL }),
  });
  actions.register({
    name: "get_group",
    description: "Read one SplitFlow group in full: total spent, what each member paid, received and is responsible for (share) and their position, every expense with who paid and how it was split, payments already confirmed, and toSettle, the payments that would settle the group. Changes nothing. Call it to explain a debt, list or find expenses, say who paid what, or check whether a bank payment is already an expense (bankTransactionId). A position is paid minus share minus received. All amounts are worked out by SplitFlow: copy them, never add them up.",
    effect: "read",
    inputSchema: { type: "object", additionalProperties: false, required: ["groupId"], properties: { groupId: GROUP_ID } },
    execute: (args) => page().getGroup(args),
  });
  actions.register({
    name: "plan_payment",
    description: "Work out how much of the visitor's debt in one group to pay now so the bank balance stays at or above the reserve, and save it as a SplitFlow payment intent that expires in 5 minutes. Moves no money, but the page asks the visitor before saving it. Take groupId from website_get_my_debts, bankBalanceCents from Tessel Bank's reply and reserveCents from the visitor; never compute the payment yourself. Returns the plan with its summary, validUntil (the visitor's local time), intentId and the exact bankRequest to send to Tessel Bank, or ok false with a reason.",
    effect: "irreversible",
    inputSchema: {
      type: "object",
      additionalProperties: false,
      required: ["groupId", "bankBalanceCents", "reserveCents"],
      properties: {
        groupId: GROUP_ID,
        bankBalanceCents: { type: "integer", minimum: 0, maximum: MAX_CENTS, description: "Bank balance in integer cents, exactly as Tessel Bank's reply gives it, such as 8000." },
        reserveCents: { type: "integer", minimum: 0, maximum: MAX_CENTS, description: "Minimum balance to keep, in integer cents, from the visitor: 3000 for 30 euros, 3050 for 30.50. 0 when they gave none." },
      },
    },
    execute: (args) => page().planPayment(args),
  });
  actions.register({
    name: "import_expense",
    description: "Import one Tessel Bank card payment into a SplitFlow group as an expense split equally between its members. Takes only ids: SplitFlow reads who paid, the description and the amount from Tessel Bank's server, never from you. The page asks the visitor before importing. Take groupId from website_get_my_debts and transactionId (tx_...) exactly as Tessel Bank gave it. Returns status \"imported\" with the expense, status \"duplicate\" when it was imported before (nothing changed), or ok false with a reason.",
    effect: "irreversible",
    inputSchema: {
      type: "object",
      additionalProperties: false,
      required: ["groupId", "transactionId"],
      properties: {
        groupId: GROUP_ID,
        transactionId: { type: "string", minLength: 4, maxLength: 60, description: "Tessel Bank transaction id, starting with tx_." },
      },
    },
    execute: (args) => page().importExpense(args),
  });
}
