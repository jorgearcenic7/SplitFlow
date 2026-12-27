// The bank's confirmation when the assistant on its own page is about to pay: the same summary as the
// payment window, instead of the runtime's JSON. src/app/assistant.css styles the dialog.
import { formatCents, getPaymentIntent } from "./bridge/bank-api.js";
import { el, paymentSummary } from "./bridge/payment-summary.js";

/** Resolves to true when the visitor confirms, and to false on "Don't pay" or Escape. */
function ask(payment) {
  return new Promise((resolve) => {
    const dialog = el("dialog", "", "payment-review");
    const heading = Object.assign(el("h2", "Confirm this payment"), { id: "payment-review-title", tabIndex: -1, autofocus: true });
    dialog.setAttribute("aria-labelledby", heading.id);
    const confirm = el("button", `Pay ${formatCents(payment.amountCents)}`);
    const cancel = el("button", "Don't pay");
    confirm.onclick = () => dialog.close("confirm");
    cancel.onclick = () => dialog.close();
    dialog.addEventListener("close", () => {
      dialog.remove();
      resolve(dialog.returnValue === "confirm");
    });
    dialog.append(heading, el("p", "Tessel Bank checked the amount with SplitFlow. Nothing is paid until you confirm."), paymentSummary(payment), confirm, cancel);
    document.body.append(dialog);
    dialog.showModal();
  });
}

/** Anything but one payment the bank can verify goes to the runtime's own dialog, so nothing runs unasked. */
export async function confirmActions(items, runtimeDialog) {
  const intentId = items.length === 1 && items[0].action === "authorize_transfer" && items[0].arguments?.intentId;
  const intent = intentId ? await getPaymentIntent(intentId).catch(() => null) : null;
  return intent?.ok ? ask(intent.payment) : runtimeDialog(items);
}
