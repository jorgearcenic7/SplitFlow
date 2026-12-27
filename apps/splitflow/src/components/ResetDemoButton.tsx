"use client";

import { RotateCcw } from "lucide-react";
import { useState } from "react";

/**
 * Starts the whole demo over for this visitor: SplitFlow's groups first, then Tessel Bank's accounts,
 * whose form sends the visitor back to the dashboard. Only this visitor's data is touched.
 */
export function ResetDemoButton({ openbankOrigin }: { openbankOrigin: string }) {
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState(false);

  const reset = async () => {
    if (busy || !window.confirm("Reset the demo? Your expenses, plans and Tessel Bank balances go back to the start.")) return;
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
    // A top-level form post, so Tessel Bank resets the same session its own window uses.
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
      className="inline-flex min-h-11 items-center gap-2 px-1 text-sm font-medium whitespace-nowrap hover:text-brand disabled:opacity-60"
    >
      <RotateCcw aria-hidden="true" className="size-4" />
      {busy ? "Resetting…" : failed ? "Reset failed, try again" : "Reset demo"}
    </button>
  );
}
