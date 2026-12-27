// The match a partner's assistant asks for. It runs in OpenReceipts' own window: the visitor
// sees the receipt next to the bank movement and saves or cancels here, never in the partner's chat.
import { MATCH_DESCRIPTION, MATCH_INPUT_SCHEMA, getReceipt, saveMatch } from "./receipts-api.js";

export class MatchWindow {
  static definition(callers) {
    return {
      name: "propose_match",
      description: `${MATCH_DESCRIPTION} A window opens on OpenReceipts, where the visitor saves or cancels it, so never ask them in chat.`,
      effect: "irreversible",
      availability: "bridge",
      callerOrigins: callers,
      confirmsInWindow: true,
      inputSchema: MATCH_INPUT_SCHEMA,
      execute: MatchWindow.start,
    };
  }

  /** Loads the receipt first, so an unknown receipt is refused before any form. */
  static async start(args, context) {
    const found = await getReceipt(args.receiptId);
    if (!found.ok) {
      return { ok: false, reason: `${found.reason} Nothing was saved.` };
    }
    const caller = MatchWindow.hostOf(context?.callerOrigin);
    return new Promise((resolve, reject) => MatchWindow.show(found.receipt, args, caller, resolve, reject));
  }

  static show(receipt, movement, caller, resolve, reject) {
    document.title = "OpenReceipts · Confirm match";
    const sheet = Object.assign(document.createElement("link"), {
      rel: "stylesheet",
      href: new URL("./window.css", import.meta.url).href,
    });
    document.head.append(sheet);

    const el = MatchWindow.el;
    const main = document.createElement("main");
    const details = document.createElement("dl");
    for (const [label, value] of [
      ["Receipt", `${receipt.merchant} (${receipt.receiptId})`],
      ["Receipt total", receipt.total],
      ["Date", new Date(receipt.purchasedAt).toLocaleString("en-IE", { timeZone: "Europe/Rome" })],
      ["OpenBank card payment", movement.bankTxId],
    ]) {
      details.append(el("dt", label), el("dd", value));
    }
    const error = el("p", "", "error");
    error.setAttribute("role", "alert");
    error.hidden = true;
    const save = el("button", "Save suggested match");
    const cancel = el("button", "Don't save", "secondary");
    const actions = el("div", "", "actions");
    actions.append(save, cancel);
    const heading = el("h1", "Match this receipt?");
    main.append(
      el("p", "OpenReceipts · synthetic demo data", "brand"),
      heading,
      el("p", `The assistant on ${caller} suggests that this OpenBank card payment paid this receipt. OpenReceipts reads the payment from OpenBank, checks its amount and date, and saves it as a suggestion. It pays nothing and changes no balance.`),
      details,
      error,
      actions,
    );
    document.body.replaceChildren(main);
    // Start on the heading, which Enter cannot activate, so a stray Enter saves nothing.
    heading.tabIndex = -1;
    heading.focus();

    let busy = false;
    const finish = (title, text, result) => {
      main.replaceChildren(el("h1", title), el("p", text));
      resolve(result);
    };
    save.addEventListener("click", async () => {
      if (busy) return;
      busy = true;
      save.disabled = cancel.disabled = true;
      try {
        const result = await saveMatch(movement);
        if (!result.ok) {
          finish("Not saved", `${result.reason} Nothing was saved.`, result);
          return;
        }
        finish("Saved", `Suggested match with ${result.match.confidence} confidence. This window closes now.`, result);
      } catch (failure) {
        // The outcome is unknown: let the runtime report it, and never retry blindly.
        error.textContent = "We could not confirm whether the match was saved. Check Suggested matches on OpenReceipts.";
        error.hidden = false;
        reject(failure);
      }
    });
    cancel.addEventListener("click", () => {
      if (busy) return;
      busy = true;
      finish("Cancelled", "Nothing was saved. This window closes now.", {
        ok: false,
        reason: "The visitor cancelled in OpenReceipts' window. Nothing was saved.",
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
