"use client";

import { useState } from "react";
import { quietButton } from "./styles";

/**
 * Starts the whole demo over for this visitor: SplitFlow's groups first, then OpenBank's accounts,
 * whose form sends the visitor back to the dashboard. Only this visitor's data is touched.
 */
export function ResetDemoButton({ openbankOrigin }: { openbankOrigin: string }) {
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState(false);

  const reset = async () => {
    if (busy || !window.confirm("Reset the demo? Your expenses, plans and OpenBank balances go back to the start.")) return;
    setBusy(true);
    setFailed(false);
    try {
      const response = await fetch("/api/v1/demo/reset", { method: "POST" });
      if (!response.ok) throw new Error(`SplitFlow answered ${response.status}.`);
    } catch {
      setBusy(false);
      setFailed(true);
      return;
    }
    // A top-level form post, so OpenBank resets the same session its own window uses.
    const form = Object.assign(document.createElement("form"), { method: "post", action: `${openbankOrigin}/api/v1/demo/reset` });
    form.append(Object.assign(document.createElement("input"), { type: "hidden", name: "return_to", value: `${location.origin}/dashboard` }));
    document.body.append(form);
    form.submit();
  };

  return (
    <button
      type="button"
      onClick={reset}
      disabled={busy}
      className={quietButton}
    >
      {busy ? "Resetting…" : failed ? "Reset failed, try again" : "Reset demo"}
    </button>
  );
}
