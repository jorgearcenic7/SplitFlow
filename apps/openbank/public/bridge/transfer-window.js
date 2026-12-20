// The transfer a partner's assistant asks for. It runs in OpenBank's own window: the
// visitor sees what will happen and confirms or cancels here, never in the partner's chat.
import { createTransfer, formatCents, getDemoBalance } from "./bank-api.js";

const MAX_CENTS = 1_000_000;

export class TransferWindow {
  static definition(callers) {
    return {
      name: "authorize_transfer",
      description: "Pay the synthetic demo payee from the demo account, in one call. Take amountCents, reserveCents and reference exactly from the request; never compute them. A window opens on OpenBank, where the visitor checks the payment and confirms or cancels it, so never ask them to confirm in chat. Returns the transfer id, the amount and the balance after, or ok false with OpenBank's reason, such as the reserve or the visitor cancelling.",
      effect: "irreversible",
      availability: "bridge",
      callerOrigins: callers,
      confirmsInWindow: true,
      inputSchema: {
        type: "object",
        additionalProperties: false,
        required: ["amountCents", "reserveCents", "reference"],
        properties: {
          amountCents: {
            type: "integer",
            minimum: 1,
            maximum: MAX_CENTS,
            description: "Amount to pay in integer cents, from the request, such as 5000 for 50 euros.",
          },
          reserveCents: {
            type: "integer",
            minimum: 0,
            maximum: MAX_CENTS,
            description: "Minimum balance to keep after paying, in integer cents, from the request. 0 when it gives none.",
          },
          reference: {
            type: "string",
            minLength: 1,
            maxLength: 80,
            description: "Payment reference from the request, such as a SplitFlow payment intent id.",
          },
        },
      },
      execute: TransferWindow.start,
    };
  }

  /** Checks the request against the current balance, then waits for the visitor. */
  static async start(args, context) {
    const balance = await getDemoBalance();
    const balanceAfter = balance.balanceCents - args.amountCents;
    if (balanceAfter < args.reserveCents) {
      return {
        ok: false,
        reason: `The demo balance is ${balance.balance}, so paying ${formatCents(args.amountCents)} would leave less than the ${formatCents(args.reserveCents)} reserve. Nothing was paid.`,
      };
    }
    const state = {
      args,
      balance,
      balanceAfter,
      caller: TransferWindow.hostOf(context?.callerOrigin),
      // One key per window, so a double click or a retry never pays twice.
      idempotencyKey: crypto.randomUUID(),
      busy: false,
    };
    return new Promise((resolve, reject) => TransferWindow.show(state, resolve, reject));
  }

  static show(state, resolve, reject) {
    const { args, balance } = state;
    document.title = "OpenBank · Confirm payment";
    const sheet = Object.assign(document.createElement("link"), {
      rel: "stylesheet",
      href: new URL("./window.css", import.meta.url).href,
    });
    document.head.append(sheet);

    const main = document.createElement("main");
    const details = document.createElement("dl");
    for (const [label, value] of [
      ["From", `${balance.holder}, balance ${balance.balance}`],
      ["To", "Jorge (demo)"],
      ["Amount", formatCents(args.amountCents)],
      ["Balance after", formatCents(state.balanceAfter)],
      ["Reserve kept", formatCents(args.reserveCents)],
      ["Reference", args.reference],
    ]) {
      details.append(TransferWindow.el("dt", label), TransferWindow.el("dd", value));
    }
    const error = TransferWindow.el("p", "", "error");
    error.setAttribute("role", "alert");
    error.hidden = true;
    const confirm = TransferWindow.el("button", `Pay ${formatCents(args.amountCents)}`);
    const cancel = TransferWindow.el("button", "Don't pay", "secondary");
    const actions = TransferWindow.el("div", "", "actions");
    actions.append(confirm, cancel);
    const heading = TransferWindow.el("h1", "Confirm this payment");
    main.append(
      TransferWindow.el("p", "OpenBank · synthetic demo data", "brand"),
      heading,
      TransferWindow.el("p", `The assistant on ${state.caller} asked OpenBank for this payment. Nothing is paid until you confirm here.`),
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
      try {
        const result = await createTransfer(args, state.idempotencyKey);
        if (!result.ok) {
          finish("Payment refused", `${result.reason} Nothing was paid.`, { ok: false, reason: result.reason });
          return;
        }
        finish("Paid", `Transfer ${result.transfer.id} is done. This window closes now.`, {
          ok: true,
          transferId: result.transfer.id,
          amount: formatCents(result.transfer.amount_cents),
          balanceAfter: formatCents(state.balanceAfter),
          reference: result.transfer.reference,
          synthetic: true,
          note: "Paid. The visitor confirmed it in OpenBank's own window.",
        });
      } catch (failure) {
        // The outcome is unknown: let the runtime report it, and never retry blindly.
        error.textContent = "We could not confirm whether the payment was made. Check your OpenBank account before trying again.";
        error.hidden = false;
        reject(failure);
      }
    });
    cancel.addEventListener("click", () => {
      if (state.busy) return;
      state.busy = true;
      finish("Cancelled", "Nothing was paid. This window closes now.", {
        ok: false,
        reason: "The visitor cancelled in OpenBank's window. Nothing was paid.",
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
