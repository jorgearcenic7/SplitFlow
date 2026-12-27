"use client";

import { formatCents } from "@splitflow/domain";
import type { SchedulePlan } from "@/lib/settlement";

const dueDate = new Intl.DateTimeFormat("en-IE", { dateStyle: "medium", timeZone: "UTC" });

/** Instalments the assistant proposed. Shown as a proposal only: nobody accepted it and nothing is saved. */
export function ScheduleProposal({ schedule, onDiscard }: { schedule: SchedulePlan; onDiscard: () => void }) {
  return (
    <section className="mt-4 rounded-lg border border-dashed border-amber-400 bg-amber-50 p-3 text-sm" aria-labelledby="schedule-heading">
      <p id="schedule-heading" className="font-medium text-amber-900">
        Proposed instalments · not accepted
      </p>
      <p className="text-amber-900">
        {formatCents(schedule.totalCents)} to {schedule.payToName}. {schedule.payToName} has not accepted this, nothing is
        saved and no money moves.
      </p>
      <ol className="mt-2 flex flex-col gap-1">
        {schedule.instalments.map((i) => (
          <li key={i.dueDate} className="flex justify-between gap-3">
            <span>{dueDate.format(new Date(`${i.dueDate}T00:00:00Z`))}</span>
            <span className="font-semibold tabular-nums">{formatCents(i.cents)}</span>
          </li>
        ))}
      </ol>
      <button type="button" onClick={onDiscard} className="mt-2 text-sm text-amber-900 underline">
        Discard proposal
      </button>
    </section>
  );
}
