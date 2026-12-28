/** Shown when the bank does not answer: some networks block it, and going there would end on the browser's error page. */
export const BANK_UNREACHABLE = "Tessel Bank is not answering, so nothing was changed. Check your connection or try another network.";

/** Whether this browser can reach Tessel Bank. Ask before postToBank, which leaves SplitFlow. */
export async function bankAnswers(openbankOrigin: string): Promise<boolean> {
  try {
    // Another origin's answer cannot be read, but getting one is enough.
    await fetch(`${openbankOrigin}/api/health`, { mode: "no-cors", cache: "no-store", signal: AbortSignal.timeout(8000) });
    return true;
  } catch {
    return false;
  }
}

/**
 * Changes the visitor's demo at Tessel Bank and comes back to `returnTo`. A top-level form post, so the bank
 * changes the same session its own window uses.
 */
export function postToBank(openbankOrigin: string, action: "reset" | "trap", returnTo: string) {
  const form = Object.assign(document.createElement("form"), { method: "post", action: `${openbankOrigin}/api/v1/demo/${action}` });
  form.append(Object.assign(document.createElement("input"), { type: "hidden", name: "return_to", value: `${location.origin}${returnTo}` }));
  document.body.append(form);
  form.submit();
}
