"use client";

import { formatCents } from "@splitflow/domain";
import Link from "next/link";
import { LoadState } from "@/components/LoadState";
import { balanceLabel, BalanceSummary, BigAmount } from "@/components/Money";
import { Statement } from "@/components/Statement";
import { card } from "@/components/styles";
import { groupBalances, groupTotal, memberTotals } from "@/lib/groups";
import { useStore } from "@/lib/store";

export default function DashboardPage() {
  const { groups, loadError, reload, persona } = useStore();
  if (!groups) return <LoadState error={loadError} onRetry={reload} />;
  const myGroups = groups.filter((g) => g.members.some((m) => m.id === persona));
  const { owedCents, oweCents } = memberTotals(myGroups, persona);
  const totalCents = owedCents - oweCents;

  return (
    <div className="flex flex-col gap-5">
      <Statement
        figures={[
          { label: "Owed to you", value: formatCents(owedCents) },
          { label: "You owe others", value: formatCents(oweCents) },
        ]}
      >
        <p className="text-[17px] text-night-muted">{balanceLabel(totalCents)}</p>
        <BigAmount cents={Math.abs(totalCents)} />
      </Statement>

      <h1 className="mt-2 text-xl font-bold">Your groups</h1>
      <ul className="grid gap-5 @2xl:grid-cols-2">
        {myGroups.map((group) => (
          <li key={group.id}>
            <Link href={`/groups/${group.id}`} className={`${card} flex items-center justify-between gap-3 transition-colors hover:border-brand`}>
              <span className="flex min-w-0 flex-col gap-1">
                <span className="text-lg font-bold">{group.name}</span>
                <span className="text-sm text-muted">{group.members.map((m) => m.name).join(", ")}</span>
                <span className="text-sm text-muted">{formatCents(groupTotal(group))} spent</span>
              </span>
              <BalanceSummary cents={groupBalances(group).get(persona) ?? 0} />
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}
