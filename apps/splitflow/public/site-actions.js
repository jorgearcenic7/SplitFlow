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
    description: "Read who the visitor is, their SplitFlow groups (id, name and members with ids and names), what they owe in each group (group id, who to pay, amount in cents) and their current payment plan, if any. Changes nothing. Call it before answering about debts or paying, in each turn that needs it: the visitor can also use the page.",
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
  actions.register({
    name: "propose_receipt_split",
    description: "Show an OpenReceipts receipt on the group page as a draft expense split by item, for the visitor to review, change and add. Saves nothing. Take receiptId from the request or OpenReceipts' reply, groupId and member ids from website_get_my_debts, and payerId for who paid (the visitor's own id when they paid). In lines, give only the lines that not everyone shared, each with its lineId from OpenReceipts' reply and the member ids who shared it; every other line is shared by everyone. Never pass amounts: SplitFlow reads them from OpenReceipts and splits them in code. Returns each member's share, or ok false with a reason.",
    effect: "write",
    inputSchema: {
      type: "object",
      additionalProperties: false,
      required: ["groupId", "receiptId", "payerId"],
      properties: {
        groupId: { type: "string", minLength: 1, maxLength: 40, description: "Group id from website_get_my_debts, such as \"rome\"." },
        receiptId: { type: "string", minLength: 4, maxLength: 64, description: "OpenReceipts receipt id, such as rcp_rome-trattoria." },
        payerId: { type: "string", minLength: 1, maxLength: 40, description: "Member id of who paid the receipt." },
        lines: {
          type: "array",
          maxItems: 50,
          description: "Lines not shared by everyone. Leave it out when everyone shared everything.",
          items: {
            type: "object",
            additionalProperties: false,
            required: ["lineId", "memberIds"],
            properties: {
              lineId: { type: "string", minLength: 1, maxLength: 20, description: "Line id from OpenReceipts' reply, such as l4." },
              memberIds: { type: "array", minItems: 1, maxItems: 20, items: { type: "string", minLength: 1, maxLength: 40 }, description: "Member ids who shared this line." },
            },
          },
        },
      },
    },
    execute: (args) => page().proposeReceiptSplit(args),
  });
  actions.register({
    name: "propose_schedule",
    description: "Propose instalments with dates for what the visitor still owes in one group: what is left after today's payment plan, or the whole debt without one. SplitFlow computes every amount and date; never pass amounts. Only shows the proposal on the group page: nobody has accepted it, nothing is saved and no money moves. Take groupId from website_get_my_debts and instalments and intervalDays from the visitor (monthly is 30 days). Returns the instalments and a summary, or ok false with a reason.",
    effect: "write",
    inputSchema: {
      type: "object",
      additionalProperties: false,
      required: ["groupId", "instalments", "intervalDays"],
      properties: {
        groupId: { type: "string", minLength: 1, maxLength: 40, description: "Group id from website_get_my_debts, such as \"rome\"." },
        instalments: { type: "integer", minimum: 1, maximum: 12, description: "Number of instalments the visitor wants, such as 2." },
        intervalDays: { type: "integer", minimum: 1, maximum: 90, description: "Days between instalments: 7 weekly, 30 monthly." },
      },
    },
    execute: (args) => page().proposeSchedule(args),
  });
}
