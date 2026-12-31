// Takes what can be paid from the bank's own answer, so no model passes on an amount. Also keeps "Pay the planned
// payment" on track with a slow or weak model: the runtime allows one request per partner and 90 seconds of agents' work in each message. The visitor still allows the request on the consent card and
// confirms the payment in the bank's window.

const PAY = /^\W*(?:(?:yes|ok|okay|please|sí|vale)\W+)?(?:(?:pay|send)(?: (?:it|now|the plan|the payment|the planned payment))*(?: (?:with|to|through) tessel bank)?|págalo|envíalo|(?:paga|envía)(?: el (?:plan|pago(?: planificado)?))?(?: (?:con|a) tessel bank)?)(?: now| please| ya)?\W*$/i;

/** The reserve as the page's own button writes it. Any other wording is left to the model, and the visitor checks it in the plan. */
const RESERVE = /\bkeeping (\d+)(?:[.,](\d{2}))? euros\b/i;

function typedReserveCents(text) {
  const [, euros, cents = "0"] = RESERVE.exec(text) ?? [];
  return euros === undefined ? null : Number(euros) * 100 + Number(cents);
}

/** After this many refusals in one message, the visitor decides on the consent card as usual. */
const MAX_REFUSALS = 2;

const ASK_BANK_FIRST =
  "Nothing was planned, because Tessel Bank has not said how much can be paid keeping the visitor's reserve. If tesselbank was not asked in this message, ask it that first and then plan again. If it was, stop and tell the visitor to send the request again.";

/**
 * Wraps the engine's own methods; the runtime's files stay as published. getPlan returns the agent's view of the plan.
 * onSeparateDemo runs when the bank answers from a copy of the demo that its own window does not share.
 * setPayable gets what the bank answered in this message, { payableCents, reserveCents }, or null when a new one starts.
 */
export function guardPayments(engine, getPlan, setPayable, onSeparateDemo = () => {}) {
  const runTurn = engine.runTurn.bind(engine);
  const requestConsent = engine.requestConsent.bind(engine);
  const execute = engine.actions.execute.bind(engine.actions);
  let plan = null; // The plan this message pays, if any.
  let reserveCents = null; // What the visitor typed, so a tricked model cannot ask the bank to keep less.
  let bankAnswered = false;
  let refusals = 0;
  let turn = null;

  // Tell the model what to send, which saves it a call to read the plan.
  engine.runTurn = async (text, options) => {
    refusals = 0;
    bankAnswered = false;
    setPayable(null);
    reserveCents = typedReserveCents(text);
    // Only a plain "pay it" counts, never a message that names a group or an amount.
    const saved = PAY.test(text) ? await getPlan() : null;
    plan = saved && !saved.expired ? saved : null;
    const hint = plan ? `\n\n(SplitFlow's page: the plan is saved and still valid. Call tesselbank now with exactly this request: "${plan.bankRequest}". It is only for this payment: the rest of the debt is not planned.)` : "";
    return runTurn(text + hint, options);
  };

  // Asking the bank anything else first would use up its one request, so stop that before it leaves the page.
  engine.requestConsent = async (info, composition) => {
    turn = composition;
    if (plan && !info.requestText.includes(plan.intentId) && refusals < MAX_REFUSALS) {
      refusals += 1;
      throw new Error(`Nothing was sent. The plan is already saved, so there is nothing else to ask. Call this tool again now with exactly this request: "${plan.bankRequest}"`);
    }
    return requestConsent(info, composition);
  };

  engine.actions.execute = async (actions, confirm, id) => {
    // Without the bank's answer there is no plan to confirm, so tell the model instead of asking the visitor.
    if (!bankAnswered && actions.some(({ entry }) => entry.name === "plan_payment")) throw new Error(ASK_BANK_FIRST);
    // The runtime stops the agents' clock while the visitor reads a card, but not while they are in the bank's window.
    const run = () => execute(actions, confirm, id);
    const inBankWindow = actions.some(({ entry }) => entry.availability === "bridge" && entry.effect !== "read");
    const receipts = await (inBankWindow ? engine.askVisitor(run, turn) : run());
    if (receipts?.some(({ result }) => result?.separateDemo)) onSeparateDemo();
    const asked = actions.findIndex(({ entry }) => entry.availability === "bridge" && entry.name === "get_payable_amount");
    const answer = receipts?.[asked]?.status === "succeeded" ? receipts[asked].result : null;
    if (answer && (reserveCents === null || answer.reserveCents === reserveCents)) {
      bankAnswered = true;
      setPayable(answer);
    }
    return receipts;
  };
}
