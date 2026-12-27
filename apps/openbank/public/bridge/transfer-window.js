// The transfer a partner's assistant asks for. It runs in Tessel Bank's own window: the
// visitor sees what will happen and confirms or cancels here, never in the partner's chat.
import { TRANSFER_INPUT_SCHEMA, createTransfer, formatCents, getPaymentIntent } from "./bank-api.js";

const BRAND = "Tessel Bank · synthetic demo data";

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
    document.head.append(
      Object.assign(document.createElement("meta"), { name: "viewport", content: "width=device-width, initial-scale=1" }),
      Object.assign(document.createElement("link"), { rel: "stylesheet", href: new URL("./window.css", import.meta.url).href }),
    );
    const main = document.createElement("main");
    const status = TransferWindow.el("p", "Checking the payment with SplitFlow… Nothing is paid yet.");
    status.setAttribute("role", "status");
    main.append(TransferWindow.el("p", BRAND, "brand"), status);
    document.body.replaceChildren(main);
  }

  static show(state, resolve, reject) {
    const { payment } = state;
    const main = document.createElement("main");
    const details = document.createElement("dl");
    for (const [label, value] of [
      ["From", `${payment.fromHolder}, balance ${formatCents(payment.balanceCents)}`],
      ["To", payment.toHolder],
      ["Amount", formatCents(payment.amountCents)],
      ["Balance after", formatCents(payment.balanceAfterCents)],
      ["Reserve kept", formatCents(payment.reserveCents)],
      ["SplitFlow intent", payment.intentId],
    ]) {
      details.append(TransferWindow.el("dt", label), TransferWindow.el("dd", value));
    }
    const error = TransferWindow.el("p", "", "error");
    error.setAttribute("role", "alert");
    error.hidden = true;
    const confirm = TransferWindow.el("button", `Pay ${formatCents(payment.amountCents)}`);
    const cancel = TransferWindow.el("button", "Don't pay", "secondary");
    const actions = TransferWindow.el("div", "", "actions");
    actions.append(confirm, cancel);
    const heading = TransferWindow.el("h1", "Confirm this payment");
    main.append(
      TransferWindow.el("p", BRAND, "brand"),
      heading,
      TransferWindow.el("p", `The assistant on ${state.caller} asked Tessel Bank for this payment. Tessel Bank checked the amount with SplitFlow. Nothing is paid until you confirm here.`),
      details,
      error,
      actions,
    );
    document.body.replaceChildren(main);
    // Start on the heading, which Enter cannot activate, so a stray Enter pays nothing.
    heading.tabIndex = -1;
    heading.focus();

    const finish = (title, text, result) => {
      main.replaceChildren(TransferWindow.el("h1", title), TransferWindow.el("p", text));
      resolve(result);
    };

    confirm.addEventListener("click", async () => {
      if (state.busy) return;
      state.busy = true;
      confirm.disabled = cancel.disabled = true;
      confirm.textContent = "Paying…";
      try {
        const result = await createTransfer(payment.intentId, state.idempotencyKey);
        if (!result.ok) {
          finish("Payment refused", `${result.reason} Nothing was paid.`, { ok: false, reason: result.reason });
          return;
        }
        finish("Paid", `Transfer ${result.transfer.id} is done. This window closes now.`, {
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
      finish("Cancelled", "Nothing was paid. This window closes now.", {
        ok: false,
        reason: "The visitor cancelled in Tessel Bank's window. Nothing was paid.",
      });
    });
  }

  static hostOf(origin) {
    try {
      return new URL(origin).host;
    } catch {
      return "another site";
    }
  }

  static el(tag, text, className = "") {
    const element = document.createElement(tag);
    element.textContent = text;
    if (className) element.className = className;
    return element;
  }
}
