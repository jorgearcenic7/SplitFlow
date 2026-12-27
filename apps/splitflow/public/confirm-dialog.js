// The confirmation before an agent's action runs, in plain words instead of the runtime's JSON. The page words it
// (src/lib/action-review.ts); this file only shows it. assistant.css styles it with the runtime's own dialogs.

function el(tag, text) {
  return Object.assign(document.createElement(tag), { textContent: text });
}

/** Resolves to true when the visitor confirms, and to false on Cancel or Escape. */
function ask({ title, figures, note, confirmLabel }) {
  return new Promise((resolve) => {
    const dialog = document.createElement("dialog");
    dialog.className = "action-review";
    const heading = Object.assign(el("h2", title), { id: "action-review-title", tabIndex: -1, autofocus: true });
    dialog.setAttribute("aria-labelledby", heading.id);
    const details = document.createElement("dl");
    for (const { label, value } of figures) {
      const row = document.createElement("div");
      row.append(el("dt", label), el("dd", value));
      details.append(row);
    }
    const confirm = el("button", confirmLabel);
    const cancel = el("button", "Cancel");
    confirm.onclick = () => dialog.close("confirm");
    cancel.onclick = () => dialog.close();
    dialog.addEventListener("close", () => {
      dialog.remove();
      resolve(dialog.returnValue === "confirm");
    });
    dialog.append(heading, details, el("p", note), confirm, cancel);
    document.body.append(dialog);
    dialog.showModal();
  });
}

/** Asks about the actions one by one. Any the page cannot word go to the runtime's dialog, so none runs unasked. */
export async function confirmActions(items, runtimeDialog) {
  const reviews = await Promise.all(items.map((item) => globalThis.splitflowPage?.reviewAction(item))).catch(() => []);
  if (reviews.length === 0 || !reviews.every(Boolean)) return runtimeDialog(items);
  for (const review of reviews) {
    if (!(await ask(review))) return false;
  }
  return true;
}
