// The transfer a partner's assistant asks for. It runs in Tessel Bank's own window: the
// visitor sees what will happen and confirms or cancels here, never in the partner's chat.
import { TRANSFER_INPUT_SCHEMA, createTransfer, formatCents, getPaymentIntent } from "./bank-api.js";
import { el, paymentSummary } from "./payment-summary.js";

/** The caller closes this window as soon as it has the result, so the receipt stays this long first. */
const RECEIPT_MS = 2500;

export class TransferWindow {
  static definition(callers) {
    return {
      name: "authorize_transfer",
      description: "Pay a SplitFlow payment intent from the synthetic demo account, in one call. Take intentId exactly from the request. Tessel Bank reads the amount, reserve and payee from SplitFlow itself, so never pass or compute amounts. A window opens on Tessel Bank, where the visitor checks the payment and confirms or cancels it, so never ask them to confirm in chat. Returns the transfer id, the amount and the balance after, or ok false with Tessel Bank's reason, such as an expired intent, the reserve or the visitor cancelling.",
      effect: "irreversible",
      availability: "bridge",
      callerOrigins: callers,
      confirmsInWindow: true,
      inputSchema: TRANSFER_INPUT_SCHEMA,
      execute: TransferWindow.start,
    };
  }

  /** Loads the intent as Tessel Bank verified it with SplitFlow, then waits for the visitor. */
  static async start(args, context) {
    TransferWindow.showLoading();
    const intent = await getPaymentIntent(args.intentId);
    if (!intent.ok) {
      return { ok: false, reason: `${intent.reason} Nothing was paid.` };
    }
    const state = {
      payment: intent.payment,
      caller: TransferWindow.hostOf(context?.callerOrigin),
      // One key per window, so a double click or a retry never pays twice.
      idempotencyKey: crypto.randomUUID(),
      busy: false,
    };
    return new Promise((resolve, reject) => TransferWindow.show(state, resolve, reject));
  }

  /** What the visitor sees while Tessel Bank reads the intent, instead of a blank window. */
  static showLoading() {
    document.title = "Tessel Bank · Confirm payment";
    document.documentElement.lang = "en";
    const stylesheet = (file) => Object.assign(document.createElement("link"), { rel: "stylesheet", href: new URL(file, import.meta.url).href });
    document.head.append(
      Object.assign(document.createElement("meta"), { name: "viewport", content: "width=device-width, initial-scale=1" }),
      Object.assign(document.createElement("link"), { rel: "icon", href: new URL("../mark.svg", import.meta.url).href }),
      stylesheet("./brand.css"),
      stylesheet("./window.css"),
    );
    const mark = Object.assign(document.createElement("img"), { src: new URL("../mark.svg", import.meta.url).href, alt: "", width: 32, height: 32 });
    const header = document.createElement("header");
    header.append(mark, el("p", "Tessel Bank", "brand"), el("p", "Simulated bank, synthetic money"));
    const status = el("p", "Checking the payment with SplitFlow. Nothing is paid yet.");
    status.setAttribute("role", "status");
    const main = document.createElement("main");
    main.append(status);
    document.body.replaceChildren(header, main);
  }

  static show(state, resolve, reject) {
    const { payment } = state;
    const main = document.querySelector("main");
    const error = el("p", "", "error");
    error.setAttribute("role", "alert");
    error.hidden = true;
    const confirm = el("button", `Pay ${formatCents(payment.amountCents)}`);
    const cancel = el("button", "Don't pay", "secondary");
    const actions = el("div", "", "actions");
    actions.append(confirm, cancel);
    const summary = paymentSummary(payment);
    TransferWindow.showStep(main, "Confirm this payment", `The assistant on ${state.caller} asked for it, and Tessel Bank checked the amount with SplitFlow. Nothing is paid until you confirm here.`, summary, error, actions);

    confirm.addEventListener("click", async () => {
      if (state.busy) return;
      state.busy = true;
      confirm.disabled = cancel.disabled = true;
      confirm.textContent = "Paying…";
      try {
        const result = await createTransfer(payment.intentId, state.idempotencyKey);
        if (!result.ok) {
          TransferWindow.showStep(main, "Payment refused", `${result.reason} Nothing was paid.`);
          resolve({ ok: false, reason: result.reason });
          return;
        }
        summary.classList.add("paid");
        summary.querySelector("dd").textContent = payment.fromHolder; // Its balance was the one before paying.
        TransferWindow.showStep(main, `${payment.toHolder} has been paid`, "The payment is done. This window closes by itself.", summary);
        setTimeout(resolve, RECEIPT_MS, {
          ok: true,
          transferId: result.transfer.id,
          amount: formatCents(result.transfer.amount_cents),
          balanceAfter: formatCents(payment.balanceAfterCents),
          intentId: result.transfer.intent_id,
          synthetic: true,
          note: "Paid. The visitor confirmed it in Tessel Bank's own window.",
        });
      } catch (failure) {
        // The outcome is unknown: let the runtime report it, and never retry blindly.
        error.textContent = "We could not confirm whether the payment was made. Check your Tessel Bank account before trying again.";
        error.hidden = false;
        actions.remove();
        reject(failure);
      }
    });
    cancel.addEventListener("click", () => {
      if (state.busy) return;
      state.busy = true;
      TransferWindow.showStep(main, "Payment cancelled", "Nothing was paid. This window closes by itself.");
      resolve({
        ok: false,
        reason: "The visitor cancelled in Tessel Bank's window. Nothing was paid.",
      });
    });
  }

  /** Shows a step and starts on its heading, which Enter cannot activate, so a stray Enter pays nothing. */
  static showStep(main, title, text, ...content) {
    const heading = el("h1", title);
    heading.tabIndex = -1;
    main.replaceChildren(heading, el("p", text), ...content);
    heading.focus();
  }

  static hostOf(origin) {
    try {
      return new URL(origin).host;
    } catch {
      return "another site";
    }
  }
}
