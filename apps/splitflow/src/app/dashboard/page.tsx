"use client";

import { computeBalances, formatCents } from "@splitflow/domain";
import Link from "next/link";
import { LoadState } from "@/components/LoadState";
import { BalanceSummary } from "@/components/Money";
import { groupTotal } from "@/lib/groups";
import { useStore } from "@/lib/store";

export default function DashboardPage() {
  const { groups, loadError, persona } = useStore();
  if (!groups) return <LoadState error={loadError} />;
  const myGroups = groups.filter((g) => g.members.some((m) => m.id === persona));

  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="text-2xl font-bold">Your groups</h1>
        <p className="text-slate-600">Split shared expenses and settle them through your bank, with your permission.</p>
      </div>
      <ul className="grid gap-4 sm:grid-cols-2">
        {myGroups.map((group) => {
          const balances = computeBalances(
            group.members.map((m) => m.id),
            group.expenses,
          );
          const mine = balances.get(persona) ?? 0;
          return (
            <li key={group.id}>
              <Link
                href={`/groups/${group.id}`}
                className="flex flex-col gap-2 rounded-xl border border-slate-200 bg-white p-5 shadow-sm transition hover:border-emerald-400"
              >
                <span className="text-lg font-semibold">{group.name}</span>
                <span className="text-sm text-slate-500">
                  {group.members.length} members · {formatCents(groupTotal(group))} spent
                </span>
                <span className="text-sm">
                  <BalanceSummary cents={mine} />
                </span>
              </Link>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
