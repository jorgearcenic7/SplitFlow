"use client";

import {
  parseCents,
  splitByAmounts,
  splitByPercentages,
  splitEqually,
  type MemberId,
  type Share,
} from "@splitflow/domain";
import { useState, type FormEvent } from "react";
import type { Group, NewExpense } from "@/lib/groups";

type SplitMode = "equal" | "exact" | "percent";

const MODES: { id: SplitMode; label: string }[] = [
  { id: "equal", label: "Equally" },
  { id: "exact", label: "Exact amounts" },
  { id: "percent", label: "Percentages" },
];

const inputClass = "rounded-md border border-slate-300 bg-white px-3 py-2";

function buildShares(
  mode: SplitMode,
  amount: number,
  group: Group,
  included: Set<MemberId>,
  values: Record<MemberId, string>,
): Share[] {
  const ids = group.members.map((m) => m.id);
  switch (mode) {
    case "equal":
      return splitEqually(
        amount,
        ids.filter((id) => included.has(id)),
      );
    case "exact":
      return splitByAmounts(
        amount,
        ids.map((memberId) => ({ memberId, cents: parseCents(values[memberId] || "0") })),
      );
    case "percent":
      // "12.5" percent parses like "12.50" euros: 1250 basis points.
      return splitByPercentages(
        amount,
        ids.map((memberId) => ({ memberId, bp: parseCents(values[memberId] || "0") })),
      );
  }
}

export function AddExpenseForm({ group, onAdd }: { group: Group; onAdd: (expense: NewExpense) => Promise<void> }) {
  const [description, setDescription] = useState("");
  const [amount, setAmount] = useState("");
  const [payerId, setPayerId] = useState(group.members[0]?.id ?? "");
  const [mode, setMode] = useState<SplitMode>("equal");
  const [included, setIncluded] = useState(() => new Set(group.members.map((m) => m.id)));
  const [values, setValues] = useState<Record<MemberId, string>>({});
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const toggle = (id: MemberId) =>
    setIncluded((current) => {
      const next = new Set(current);
      if (!next.delete(id)) next.add(id);
      return next;
    });

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    if (saving) return;
    setSaving(true);
    try {
      if (!description.trim()) throw new Error("Add a description");
      const amountCents = parseCents(amount);
      if (amountCents === 0) throw new Error("The amount must be greater than zero");
      const shares = buildShares(mode, amountCents, group, included, values);
      await onAdd({ description: description.trim(), payerId, amountCents, shares });
      setDescription("");
      setAmount("");
      setValues({});
      setError(null);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not add the expense");
    } finally {
      setSaving(false);
    }
  };

  return (
    <form onSubmit={submit} className="flex flex-col gap-4 rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
      <h2 className="text-lg font-semibold">Add an expense</h2>
      <div className="grid gap-3 sm:grid-cols-3">
        <label className="flex flex-col gap-1 text-sm sm:col-span-2">
          Description
          <input
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            className={inputClass}
            placeholder="Taxi to the airport"
          />
        </label>
        <label className="flex flex-col gap-1 text-sm">
          Amount (EUR)
          <input
            value={amount}
            onChange={(e) => setAmount(e.target.value)}
            inputMode="decimal"
            className={inputClass}
            placeholder="45.00"
          />
        </label>
        <label className="flex flex-col gap-1 text-sm">
          Paid by
          <select value={payerId} onChange={(e) => setPayerId(e.target.value)} className={inputClass}>
            {group.members.map((m) => (
              <option key={m.id} value={m.id}>
                {m.name}
              </option>
            ))}
          </select>
        </label>
        <fieldset className="flex flex-col gap-1 text-sm sm:col-span-2">
          <legend className="mb-1">Split</legend>
          <div className="flex flex-wrap gap-2">
            {MODES.map((m) => (
              <button
                key={m.id}
                type="button"
                onClick={() => setMode(m.id)}
                aria-pressed={mode === m.id}
                className={`rounded-full border px-3 py-1 ${mode === m.id ? "border-emerald-600 bg-emerald-600 text-white" : "border-slate-300 bg-white"}`}
              >
                {m.label}
              </button>
            ))}
          </div>
        </fieldset>
      </div>

      <ul className="flex flex-col gap-2 text-sm">
        {group.members.map((m) => (
          <li key={m.id} className="flex items-center justify-between gap-3">
            {mode === "equal" ? (
              <label className="flex items-center gap-2">
                <input type="checkbox" checked={included.has(m.id)} onChange={() => toggle(m.id)} />
                {m.name}
              </label>
            ) : (
              <>
                <span>{m.name}</span>
                <input
                  aria-label={`${m.name} ${mode === "exact" ? "amount" : "percentage"}`}
                  value={values[m.id] ?? ""}
                  onChange={(e) => setValues({ ...values, [m.id]: e.target.value })}
                  inputMode="decimal"
                  placeholder={mode === "exact" ? "0.00" : "0 %"}
                  className={`${inputClass} w-28 text-right`}
                />
              </>
            )}
          </li>
        ))}
      </ul>

      {error && (
        <p role="alert" className="text-sm text-rose-700">
          {error}
        </p>
      )}
      <button
        type="submit"
        disabled={saving}
        className="self-start disabled:opacity-60 rounded-md bg-emerald-600 px-4 py-2 font-medium text-white hover:bg-emerald-700"
      >
        {saving ? "Saving…" : "Add expense"}
      </button>
    </form>
  );
}
