"use client";

import {
  formatCents,
  parseCents,
  splitByAmounts,
  splitByPercentages,
  splitEqually,
  type MemberId,
  type Share,
} from "@splitflow/domain";
import { Trash2, X } from "lucide-react";
import { useEffect, useRef, useState, type FormEvent } from "react";
import { field, iconButton, primaryButton, secondaryButton } from "@/components/styles";
import type { Group, GroupExpense, NewExpense } from "@/lib/groups";
import { Avatar } from "./Avatar";

type SplitMode = "equal" | "exact" | "percent";

const MODES: { id: SplitMode; label: string }[] = [
  { id: "equal", label: "Equally" },
  { id: "exact", label: "Amounts" },
  { id: "percent", label: "Percent" },
];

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

/** Each member's part of the amount typed so far, or null while it cannot be split. */
function previewShares(...args: Parameters<typeof buildShares>): Share[] | null {
  try {
    return buildShares(...args);
  } catch {
    return null;
  }
}

const parseAmount = (text: string) => {
  try {
    return parseCents(text);
  } catch {
    return 0;
  }
};

/** Cents as the visitor would type them: 1250 is "12.50". */
const typed = (cents: number) => (cents / 100).toFixed(2);

const today = () => new Date().toLocaleDateString("sv-SE");

/** How the form starts: empty for a new expense, or with an expense's own details. */
function initialSplit(group: Group, expense?: GroupExpense) {
  if (!expense) return { mode: "equal" as const, included: new Set(group.members.map((m) => m.id)), values: {} };
  const sharing = expense.shares.filter((s) => s.cents > 0);
  const included = new Set(sharing.map((s) => s.memberId));
  const equal = buildShares("equal", expense.amountCents, group, included, {});
  const isEqual = sharing.every((s) => equal.some((e) => e.memberId === s.memberId && e.cents === s.cents));
  return {
    mode: isEqual ? ("equal" as const) : ("exact" as const),
    included,
    values: isEqual ? {} : Object.fromEntries(expense.shares.map((s) => [s.memberId, typed(s.cents)])),
  };
}

/** Adds an expense, or edits and deletes the one given. */
export function ExpenseDialog({
  group,
  expense,
  onSave,
  onDelete,
  onClose,
}: {
  group: Group;
  expense?: GroupExpense;
  onSave: (expense: NewExpense) => Promise<void>;
  onDelete?: () => Promise<void>;
  onClose: () => void;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  useEffect(() => dialog.current?.showModal(), []);

  const [description, setDescription] = useState(expense?.description ?? "");
  const [date, setDate] = useState(() => expense?.date ?? today());
  const [amount, setAmount] = useState(expense ? typed(expense.amountCents) : "");
  const [payerId, setPayerId] = useState(expense?.payerId ?? group.members[0]?.id ?? "");
  const [initial] = useState(() => initialSplit(group, expense));
  const [mode, setMode] = useState<SplitMode>(initial.mode);
  const [included, setIncluded] = useState<Set<MemberId>>(initial.included);
  const [values, setValues] = useState<Record<MemberId, string>>(initial.values);
  const imported = expense?.bankTxId !== undefined;
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const shares = mode === "equal" ? previewShares(mode, parseAmount(amount), group, included, values) : null;

  const toggle = (id: MemberId) =>
    setIncluded((current) => {
      const next = new Set(current);
      if (!next.delete(id)) next.add(id);
      return next;
    });

  /** Runs a change and closes, or stays open and says why it failed. */
  const run = async (change: () => Promise<void>) => {
    if (saving) return;
    setSaving(true);
    setError(null);
    try {
      await change();
      dialog.current?.close();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not save the expense");
      setSaving(false);
    }
  };

  const submit = (event: FormEvent) => {
    event.preventDefault();
    void run(async () => {
      if (!description.trim()) throw new Error("Add a description");
      const amountCents = parseCents(amount);
      if (amountCents === 0) throw new Error("The amount must be greater than zero");
      if (!date) throw new Error("Choose a date");
      await onSave({
        description: description.trim(),
        date,
        payerId,
        amountCents,
        shares: buildShares(mode, amountCents, group, included, values),
      });
    });
  };

  return (
    <dialog
      ref={dialog}
      onClose={onClose}
      aria-labelledby="expense-title"
      className="m-0 h-dvh max-h-none w-full max-w-none bg-canvas p-4 text-ink backdrop:bg-ink/50 sm:m-auto sm:h-fit sm:max-h-[calc(100dvh-2rem)] sm:w-md sm:rounded-2xl sm:p-6"
    >
      <form onSubmit={submit} className="flex min-h-full flex-col gap-4">
        <div className="flex items-center justify-between">
          <h2 id="expense-title" className="text-lg font-semibold">
            {expense ? "Edit expense" : "Add an expense"}
          </h2>
          <button type="button" onClick={() => dialog.current?.close()} aria-label="Close" className={iconButton}>
            <X aria-hidden="true" className="size-5" />
          </button>
        </div>

        <label className="flex flex-col items-center gap-1 py-3 text-sm text-muted">
          Amount (EUR)
          <input
            value={amount}
            onChange={(e) => setAmount(e.target.value)}
            inputMode="decimal"
            autoComplete="off"
            placeholder="0.00"
            readOnly={imported}
            className="w-full rounded-xl bg-transparent text-center text-6xl font-bold tracking-[-0.045em] text-ink placeholder:text-muted/50"
          />
        </label>

        <label className="flex flex-col gap-1.5 text-[13px] text-muted">
          Description
          <input
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            className={`${field} text-ink`}
            placeholder="Taxi to the airport"
          />
        </label>

        <label className="flex flex-col gap-1.5 text-[13px] text-muted">
          Date
          <input type="date" value={date} onChange={(e) => setDate(e.target.value)} className={`${field} text-ink`} />
        </label>

        <fieldset disabled={imported}>
          <legend className="mb-1.5 text-[13px] text-muted">{imported ? "Paid by (the payer and amount come from Tessel Bank)" : "Paid by"}</legend>
          <div className="flex flex-wrap gap-2">
            {group.members.map((m) => (
              <label
                key={m.id}
                className="flex min-h-13 grow cursor-pointer items-center justify-center gap-2 rounded-xl border-2 border-line bg-surface px-2 text-sm font-medium has-checked:border-brand has-focus-visible:outline-2 has-focus-visible:outline-brand"
              >
                <input type="radio" name="payer" className="sr-only" checked={payerId === m.id} onChange={() => setPayerId(m.id)} />
                <Avatar member={m} className="size-7" />
                {m.name}
              </label>
            ))}
          </div>
        </fieldset>

        <div role="group" aria-label="How to split" className="flex rounded-xl bg-sunken p-1">
          {MODES.map((m) => (
            <button
              key={m.id}
              type="button"
              onClick={() => setMode(m.id)}
              aria-pressed={mode === m.id}
              className="min-h-11 flex-1 rounded-lg text-sm font-medium aria-pressed:bg-surface aria-pressed:font-semibold"
            >
              {m.label}
            </button>
          ))}
        </div>

        <ul className="divide-y divide-line rounded-2xl border border-line bg-surface px-4">
          {group.members.map((m) => (
            <li key={m.id} className="flex min-h-15 items-center gap-3">
              {mode === "equal" ? (
                <label className="flex min-h-15 grow cursor-pointer items-center gap-3 font-medium">
                  <Avatar member={m} />
                  <span className="grow">{m.name}</span>
                  <span className="font-semibold">
                    {formatCents(shares?.find((s) => s.memberId === m.id)?.cents ?? 0)}
                  </span>
                  <input type="checkbox" className="size-5 accent-brand" checked={included.has(m.id)} onChange={() => toggle(m.id)} />
                </label>
              ) : (
                <>
                  <Avatar member={m} />
                  <span className="grow font-medium">{m.name}</span>
                  <input
                    aria-label={`${m.name} ${mode === "exact" ? "amount" : "percentage"}`}
                    value={values[m.id] ?? ""}
                    onChange={(e) => setValues({ ...values, [m.id]: e.target.value })}
                    inputMode="decimal"
                    placeholder={mode === "exact" ? "0.00" : "0 %"}
                    className="min-h-11 w-28 rounded-xl bg-sunken px-3 text-right text-base placeholder:text-muted"
                  />
                </>
              )}
            </li>
          ))}
        </ul>

        {error && (
          <p role="alert" className="text-sm text-owe">
            {error}
          </p>
        )}
        <div className="mt-auto flex gap-2.5">
          {onDelete && (
            <button
              type="button"
              disabled={saving}
              onClick={() => window.confirm("Delete this expense? The group's balances will change.") && void run(onDelete)}
              className={`${secondaryButton} min-h-14 text-owe`}
            >
              <Trash2 aria-hidden="true" className="size-4.5" />
              Delete
            </button>
          )}
          <button type="submit" disabled={saving} className={`${primaryButton} min-h-14 grow`}>
            {saving ? "Saving…" : expense ? "Save changes" : "Add expense"}
          </button>
        </div>
      </form>
    </dialog>
  );
}
