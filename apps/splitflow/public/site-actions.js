// Registers SplitFlow's page actions with the agent runtime ("actions.module" in the
// manifest). The rules live in the React app (src/lib/settlement.ts), which publishes them
// as window.splitflowPage; this file only describes them to the agents.

const MAX_CENTS = 10_000_000;

function page() {
  const current = globalThis.splitflowPage;
  if (!current) throw new Error("The SplitFlow page has not loaded yet.");
  return current;
}

export function registerActions(actions) {
  actions.register({
    name: "get_my_debts",
    description: "Read who the visitor is, their SplitFlow groups (id and name), what they owe in each group (group id, who to pay, amount in cents) and their current payment plan, if any. Changes nothing. Call it before answering about debts or paying, in each turn that needs it: the visitor can also use the page.",
    effect: "read",
    inputSchema: { type: "object", properties: {}, additionalProperties: false },
    execute: () => page().getState(),
  });
  actions.register({
    name: "plan_payment",
    description: "Work out how much of the visitor's debt in one group to pay now so the bank balance stays at or above the reserve, and save it as a SplitFlow payment intent that expires in 5 minutes. Moves no money, but the page asks the visitor before saving it. Take groupId from website_get_my_debts, bankBalanceCents from OpenBank's reply and reserveCents from the visitor; never compute the payment yourself. Returns the plan with its summary, intentId and the exact bankRequest to send to OpenBank, or ok false with a reason.",
    effect: "irreversible",
    inputSchema: {
      type: "object",
      additionalProperties: false,
      required: ["groupId", "bankBalanceCents", "reserveCents"],
      properties: {
        groupId: { type: "string", minLength: 1, maxLength: 40, description: "Group id from website_get_my_debts, such as \"rome\"." },
        bankBalanceCents: { type: "integer", minimum: 0, maximum: MAX_CENTS, description: "Bank balance in integer cents, from OpenBank's reply, such as 8000 for 80 euros." },
        reserveCents: { type: "integer", minimum: 0, maximum: MAX_CENTS, description: "Minimum balance to keep, in integer cents, from the visitor. 0 when they gave none." },
      },
    },
    execute: (args) => page().planPayment(args),
  });
  actions.register({
    name: "import_expense",
    description: "Import one OpenBank card payment into a SplitFlow group as an expense split equally between its members. Takes only ids: SplitFlow reads who paid, the description and the amount from OpenBank's server, never from you. The page asks the visitor before importing. Take groupId from website_get_my_debts and transactionId (tx_...) exactly as OpenBank gave it. Returns status \"imported\" with the expense, status \"duplicate\" when it was imported before (nothing changed), or ok false with a reason.",
    effect: "irreversible",
    inputSchema: {
      type: "object",
      additionalProperties: false,
      required: ["groupId", "transactionId"],
      properties: {
        groupId: { type: "string", minLength: 1, maxLength: 40, description: "Group id from website_get_my_debts, such as \"rome\"." },
        transactionId: { type: "string", minLength: 4, maxLength: 60, description: "OpenBank transaction id, starting with tx_." },
      },
    },
    execute: (args) => page().importExpense(args),
  });
}
