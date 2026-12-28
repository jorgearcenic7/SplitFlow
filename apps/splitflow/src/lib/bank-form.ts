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
