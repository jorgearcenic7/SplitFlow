"use client";

import { formatCents, type MemberId } from "@splitflow/domain";
import { useState } from "react";
import { askAssistant } from "@/components/Assistant";
import { memberName, type Group, type NewExpense } from "@/lib/groups";
import { draftShares, draftToExpense, type ReceiptDraft } from "@/lib/receipts";
import { useStore } from "@/lib/store";

const DEMO_RECEIPT = "rcp_rome-trattoria";
const button = "rounded-md bg-emerald-700 px-3 py-1 text-sm font-medium text-white hover:bg-emerald-800 disabled:opacity-60";
const outline = "rounded-md border border-emerald-700 px-3 py-1 text-sm font-medium text-emerald-800 hover:bg-emerald-50";

/**
 * Split an OpenReceipts receipt by item. The assistant (or the visitor) only says who shared
 * which line; amounts come from OpenReceipts and every share from packages/domain. Nothing is
 * saved until the visitor presses Add expense.
 */
export function ReceiptSplit({ group, onAdd }: { group: Group; onAdd: (expense: NewExpense) => Promise<void> }) {
  const { receiptDraft, setReceiptDraft, loadReceipt } = useStore();
  const [receiptId, setReceiptId] = useState(DEMO_RECEIPT);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const draft = receiptDraft?.groupId === group.id ? receiptDraft : null;

  const load = async () => {
    setBusy(true);
    const result = await loadReceipt(group.id, receiptId.trim());
    setError(result.ok ? null : result.reason);
    setBusy(false);
  };

  return (
    <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm" aria-labelledby="receipt-split-heading">
      <h2 id="receipt-split-heading" className="text-lg font-semibold">
        Split a receipt by item
      </h2>
      <p className="text-sm text-slate-600">
        Reads an itemized receipt from OpenReceipts (synthetic demo data). The assistant can suggest who had what; you
        review it here before anything is saved.
      </p>
      {draft ? (
        <DraftReview group={group} draft={draft} onChange={setReceiptDraft} onAdd={onAdd} />
      ) : (
        <div className="mt-3 flex flex-wrap items-end gap-2">
          <label className="flex flex-col gap-1 text-sm">
            Receipt id
            <input value={receiptId} onChange={(e) => setReceiptId(e.target.value)} className="rounded-md border border-slate-300 px-3 py-1" />
          </label>
          <button type="button" onClick={load} disabled={busy} className={outline}>
            {busy ? "Loading…" : "Split it myself"}
          </button>
          <button
            type="button"
            onClick={() =>
              askAssistant(`Split OpenReceipts receipt ${receiptId.trim()} by item in the group ${group.name} (id ${group.id}). I paid it.`)
            }
            className={button}
          >
            Ask the assistant
          </button>
        </div>
      )}
      {error && (
        <p role="alert" className="mt-2 text-sm text-rose-700">
          {error}
        </p>
      )}
    </section>
  );
}

function DraftReview({
  group,
  draft,
  onChange,
  onAdd,
}: {
  group: Group;
  draft: ReceiptDraft;
  onChange: (draft: ReceiptDraft | null) => void;
  onAdd: (expense: NewExpense) => Promise<void>;
}) {
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const everyLineShared = draft.lines.every((l) => l.memberIds.length > 0);
  const shares = everyLineShared ? draftShares(group, draft) : null;

  const toggle = (lineId: string, memberId: MemberId) =>
    onChange({
      ...draft,
      lines: draft.lines.map((l) =>
        l.lineId !== lineId
          ? l
          : { ...l, memberIds: l.memberIds.includes(memberId) ? l.memberIds.filter((id) => id !== memberId) : [...l.memberIds, memberId] },
      ),
    });

  const add = async () => {
    if (saving) return;
    setSaving(true);
    try {
      await onAdd(draftToExpense(group, draft));
      onChange(null);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not add the expense");
      setSaving(false);
    }
  };

  return (
    <div className="mt-3 flex flex-col gap-3">
      <p className="font-medium">
        {draft.merchant} · {formatCents(draft.totalCents)} · paid by{" "}
        <select value={draft.payerId} onChange={(e) => onChange({ ...draft, payerId: e.target.value })} className="rounded-md border border-slate-300 px-1">
          {group.members.map((m) => (
            <option key={m.id} value={m.id}>
              {m.name}
            </option>
          ))}
        </select>
      </p>
      <div className="overflow-x-auto">
        <table className="w-full text-sm">
          <thead className="text-left text-slate-500">
            <tr>
              <th className="py-1 font-medium">Item</th>
              <th className="py-1 text-right font-medium">Total</th>
              {group.members.map((m) => (
                <th key={m.id} className="px-2 py-1 text-center font-medium">
                  {m.name}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {draft.lines.map((l) => (
              <tr key={l.lineId} className={`border-t border-slate-100 ${l.memberIds.length === 0 ? "bg-rose-50" : ""}`}>
                <td className="py-1">{l.description}</td>
                <td className="py-1 text-right tabular-nums">{formatCents(l.cents)}</td>
                {group.members.map((m) => (
                  <td key={m.id} className="px-2 py-1 text-center">
                    <input
                      type="checkbox"
                      aria-label={`${m.name} shared ${l.description}`}
                      checked={l.memberIds.includes(m.id)}
                      onChange={() => toggle(l.lineId, m.id)}
                    />
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
          {shares && (
            <tfoot>
              <tr className="border-t border-slate-300 font-semibold">
                <td className="py-1" colSpan={2}>
                  Share
                </td>
                {shares.map((s) => (
                  <td key={s.memberId} className="px-2 py-1 text-center tabular-nums">
                    {formatCents(s.cents)}
                  </td>
                ))}
              </tr>
            </tfoot>
          )}
        </table>
      </div>
      {!everyLineShared && <p className="text-sm text-rose-700">Tick at least one person on every line.</p>}
      {error && (
        <p role="alert" className="text-sm text-rose-700">
          {error}
        </p>
      )}
      <div className="flex gap-2">
        <button type="button" onClick={add} disabled={!shares || saving} className={button}>
          {saving ? "Saving…" : `Add expense paid by ${memberName(group, draft.payerId)}`}
        </button>
        <button type="button" onClick={() => onChange(null)} className={outline}>
          Discard
        </button>
      </div>
    </div>
  );
}
