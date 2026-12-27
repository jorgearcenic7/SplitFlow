// Keeps "Pay the planned payment" on track. A bank answers one request per message, so a model that asks for the
// balance again first can no longer pay. The guard stops that request before it leaves the page and tells the model
// what to send. The visitor still allows the payment request on the consent card and confirms it in the bank's window.

const PAY = /^\W*(?:(?:yes|ok|okay|please|sí|vale)\W+)?(?:(?:pay|send)(?: (?:it|now|the plan|the payment|the planned payment))*(?: (?:with|to|through) tessel bank)?|págalo|envíalo|(?:paga|envía)(?: el (?:plan|pago(?: planificado)?))?(?: (?:con|a) tessel bank)?)(?: now| please| ya)?\W*$/i;

/** After this many refusals in one message, the visitor decides on the consent card as usual. */
const MAX_REFUSALS = 2;

export class PaymentGuard {
  #paying = false;
  #refusals = 0;

  /** Called with each message the visitor sends. Only a plain "pay it" counts, never one that names a group or an amount. */
  startMessage(text) {
    this.#paying = PAY.test(text);
    this.#refusals = 0;
  }

  /** Throws, for the model to read, when the visitor asked to pay a valid plan and this request does not pay it. */
  check(requestText, plan) {
    if (!this.#paying || !plan || plan.expired || requestText.includes(plan.intentId) || this.#refusals >= MAX_REFUSALS) return;
    this.#refusals += 1;
    throw new Error(`Nothing was sent. The plan is already saved, so no balance is needed. Call this tool again now with exactly this request: "${plan.bankRequest}"`);
  }
}
