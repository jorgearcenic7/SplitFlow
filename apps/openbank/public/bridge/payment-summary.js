// What a payment will do, as Tessel Bank shows it before the visitor confirms: in its own window
// (transfer-window.js) and in the dialog on its own page (../confirm-dialog.js). brand.css styles it.
import { formatCents } from "./bank-api.js";
import { tileParts } from "./tiles.js";

export function el(tag, text, className = "") {
  const element = document.createElement(tag);
  element.textContent = text;
  if (className) element.className = className;
  return element;
}

function tiles(cents) {
  const row = el("span", "", "tiles");
  row.setAttribute("aria-hidden", "true");
  tileParts(cents).forEach((part, index) => {
    const tile = document.createElement("span");
    tile.style.setProperty("--part", part);
    tile.style.setProperty("--i", index);
    row.append(tile);
  });
  return row;
}

/** @param payment a verified payment, from getPaymentIntent() in bank-api.js. */
export function paymentSummary(payment) {
  const list = el("dl", "", "payment");
  const add = (label, value, className, drawing) => {
    const cell = el("div", "", className);
    const detail = el("dd", value);
    if (drawing) detail.append(drawing);
    cell.append(el("dt", label), detail);
    list.append(cell);
  };
  add("From", `${payment.fromHolder}, balance ${formatCents(payment.balanceCents)}`);
  add("To", payment.toHolder);
  add("Amount", formatCents(payment.amountCents), "moves", tiles(payment.amountCents));
  add("Balance after", formatCents(payment.balanceAfterCents), "stays", tiles(payment.balanceAfterCents));
  add("You asked to keep", formatCents(payment.reserveCents));
  add("SplitFlow intent", payment.intentId, "reference");
  return list;
}
