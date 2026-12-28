"use client";

import { formatCents } from "@splitflow/domain";
import { Plus } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { LoadState } from "@/components/LoadState";
import { balanceLabel, BalanceSummary, BigAmount } from "@/components/Money";
import { NewGroupDialog } from "@/components/NewGroupDialog";
import { Statement } from "@/components/Statement";
import { secondaryButton, sectionTitle } from "@/components/styles";
import { groupBalances, groupsOf, groupTotal, memberTotals } from "@/lib/groups";
import { useStore } from "@/lib/store";

export default function DashboardPage() {
  const { groups, loadError, reload, persona } = useStore();
  const [creating, setCreating] = useState(false);
  if (!groups) return <LoadState error={loadError} onRetry={reload} />;
  const myGroups = groupsOf(groups, persona);
  const { owedCents, oweCents } = memberTotals(myGroups, persona);
  const totalCents = owedCents - oweCents;

  return (
    <div className="flex flex-col gap-8">
      <Statement
        figures={[
          { label: "Owed to you", value: formatCents(owedCents) },
          { label: "You owe others", value: formatCents(oweCents) },
        ]}
      >
        <div className="flex flex-col gap-1">
          <p className="text-muted">{balanceLabel(totalCents)}</p>
          <BigAmount cents={Math.abs(totalCents)} />
        </div>
      </Statement>

      <div className="flex items-center justify-between gap-3">
        <h1 className={sectionTitle}>Your groups</h1>
        <button type="button" onClick={() => setCreating(true)} className={secondaryButton}>
          <Plus aria-hidden="true" className="size-4.5" />
          New group
        </button>
      </div>
      <ul className="-mt-4 divide-y divide-line border-y border-line">
        {myGroups.map((group) => (
          <li key={group.id}>
            <Link href={`/groups/${group.id}`} className="group flex items-center justify-between gap-3 py-4">
              <span className="flex min-w-0 flex-col gap-1">
                <span className="font-semibold group-hover:text-brand">{group.name}</span>
                <span className="text-sm text-muted">{group.members.map((m) => m.name).join(", ")}</span>
                <span className="text-sm text-muted">{formatCents(groupTotal(group))} spent</span>
              </span>
              <BalanceSummary cents={groupBalances(group).get(persona) ?? 0} />
            </Link>
          </li>
        ))}
      </ul>
      {creating && <NewGroupDialog onClose={() => setCreating(false)} />}
    </div>
  );
}
