"use client";

import { formatCents } from "@splitflow/domain";
import Link from "next/link";
import { GroupCover } from "@/components/GroupCover";
import { LoadState } from "@/components/LoadState";
import { balanceLabel, BalanceSummary, BigAmount } from "@/components/Money";
import { darkCard } from "@/components/styles";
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
      <section className={`${darkCard} flex flex-col gap-5`}>
        <div className="flex flex-col gap-3">
          <p className="text-night-muted">{balanceLabel(totalCents)}</p>
          <BigAmount cents={Math.abs(totalCents)} />
        </div>
        <dl className="grid grid-cols-2 gap-4 border-t border-night-line pt-4">
          <div>
            <dt className="text-[13px] text-night-muted">Owed to you</dt>
            <dd className="text-lg font-semibold text-mint tabular-nums">{formatCents(owedCents)}</dd>
          </div>
          <div>
            <dt className="text-[13px] text-night-muted">You owe others</dt>
            <dd className="text-lg font-semibold text-peach tabular-nums">{formatCents(oweCents)}</dd>
          </div>
        </dl>
      </section>

      <h1 className="mt-2 text-xl font-semibold tracking-tight">Your groups</h1>
      <ul className="grid gap-5 @2xl:grid-cols-2">
        {myGroups.map((group) => (
          <li key={group.id}>
            <Link href={`/groups/${group.id}`} className="block overflow-hidden rounded-3xl bg-surface transition-shadow hover:shadow-lg">
              <GroupCover groupId={group.id} className="h-24 @2xl:h-36" />
              <span className="flex items-center justify-between gap-3 p-4 sm:px-5">
                <span className="flex flex-col gap-1">
                  <span className="text-lg font-semibold tracking-tight">{group.name}</span>
                  <span className="text-[13px] text-muted">
                    {group.members.length} people · {formatCents(groupTotal(group))} spent
                  </span>
                </span>
                <BalanceSummary cents={groupBalances(group).get(persona) ?? 0} />
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}
