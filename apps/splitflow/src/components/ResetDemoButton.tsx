"use client";

import { RotateCcw } from "lucide-react";
import { useState } from "react";
import { BANK_UNREACHABLE, bankAnswers, postToBank } from "@/lib/bank-form";

/**
 * Starts the whole demo over for this visitor: SplitFlow's groups first, then Tessel Bank's accounts,
 * whose form sends the visitor back to the dashboard. Resets neither when the bank does not answer. Only this visitor's data is touched.
 */
export function ResetDemoButton({ openbankOrigin }: { openbankOrigin: string }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const reset = async () => {
    if (busy || !window.confirm("Reset the demo? Your expenses, plans and Tessel Bank balances go back to the start.")) return;
    setBusy(true);
    setError(null);
    const fail = (message: string) => {
      setBusy(false);
      setError(message);
    };
    if (!(await bankAnswers(openbankOrigin))) return fail(BANK_UNREACHABLE);
    try {
      const response = await fetch("/api/v1/demo/reset", { method: "POST" });
      if (!response.ok) throw new Error(`SplitFlow answered ${response.status}.`);
    } catch {
      return fail("SplitFlow could not reset the demo. Try again.");
    }
    postToBank(openbankOrigin, "reset", "/dashboard");
  };

  return (
    <div className="relative">
      <button
        type="button"
        onClick={reset}
        disabled={busy}
        className="inline-flex min-h-11 items-center gap-2 text-sm font-medium whitespace-nowrap hover:text-brand disabled:opacity-60"
      >
        <RotateCcw aria-hidden="true" className="size-4" />
        {busy ? "Resetting…" : error ? "Retry reset" : "Reset demo"}
      </button>
      {error && (
        <p role="alert" className="absolute top-full right-0 z-20 lg:top-auto lg:right-auto lg:bottom-full lg:left-0 w-72 rounded-xl border border-line bg-surface p-3 text-sm text-owe shadow-lg">
          {error}
        </p>
      )}
    </div>
  );
}
