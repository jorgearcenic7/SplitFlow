"use client";

import { computeBalances, formatCents, suggestTransfers } from "@splitflow/domain";
import Link from "next/link";
import { notFound } from "next/navigation";
import { AddExpenseForm } from "@/components/AddExpenseForm";
import { askAssistant } from "@/components/Assistant";
import { LoadState } from "@/components/LoadState";
import { Balance, BalanceSummary } from "@/components/Money";
import { groupTotal, memberName } from "@/lib/groups";
import { useStore } from "@/lib/store";

const card = "rounded-xl border border-slate-200 bg-white p-5 shadow-sm";
const button = "rounded-md bg-emerald-700 px-3 py-1 text-sm font-medium text-white hover:bg-emerald-800";
const DEMO_RESERVE_EUROS = 30;

export function GroupView({ groupId }: { groupId: string }) {
  const { groups, loadError, persona, plan, addExpense } = useStore();
  if (!groups) return <LoadState error={loadError} />;
  const group = groups.find((g) => g.id === groupId);
  if (!group) notFound();

  const balances = computeBalances(
    group.members.map((m) => m.id),
    group.expenses,
  );
  const transfers = suggestTransfers(balances);
  const isMember = balances.has(persona);

  return (
    <div className="flex flex-col gap-6">
      <div>
        <Link href="/dashboard" className="text-sm text-emerald-700 hover:underline">
          ← All groups
        </Link>
        <h1 className="mt-1 text-2xl font-bold">{group.name}</h1>
        <p className="text-slate-600">
          {formatCents(groupTotal(group))} spent
          {isMember && (
            <>
              {" · "}
              <BalanceSummary cents={balances.get(persona) ?? 0} />
            </>
          )}
        </p>
      </div>

      <div className="grid gap-6 md:grid-cols-2">
        <section className={card}>
          <h2 className="mb-3 text-lg font-semibold">Balances</h2>
          <ul className="flex flex-col gap-2">
            {group.members.map((m) => (
              <li key={m.id} className="flex justify-between">
                <span>{m.name}</span>
                <Balance cents={balances.get(m.id) ?? 0} />
              </li>
            ))}
          </ul>
        </section>

        <section className={card}>
          <h2 className="mb-3 text-lg font-semibold">Settle up</h2>
          {transfers.length === 0 ? (
            <p className="text-slate-500">Everyone is settled up.</p>
          ) : (
            <ul className="flex flex-col gap-3">
              {transfers.map((t) => (
                <li key={`${t.fromId}-${t.toId}`} className="flex flex-wrap items-center justify-between gap-2">
                  <span>
                    {memberName(group, t.fromId)} pays {memberName(group, t.toId)}{" "}
                    <span className="font-semibold tabular-nums">{formatCents(t.cents)}</span>
                  </span>
                  {t.fromId === persona && (
                    <button
                      type="button"
                      onClick={() =>
                        askAssistant(
                          `Plan my payment for the group ${group.name} (id ${group.id}) with OpenBank, keeping ${DEMO_RESERVE_EUROS} euros in the bank.`,
                        )
                      }
                      className={button}
                    >
                      Pay with OpenBank
                    </button>
                  )}
                </li>
              ))}
            </ul>
          )}
          {plan?.groupId === group.id && (
            <div className="mt-4 rounded-lg bg-emerald-50 p-3 text-sm">
              <p className="font-medium text-emerald-900">Payment plan</p>
              <p className="text-emerald-900">{plan.summary}</p>
              <button
                type="button"
                onClick={() => askAssistant("Pay the planned payment with OpenBank.")}
                className={`${button} mt-2`}
              >
                Send to OpenBank
              </button>
            </div>
          )}
        </section>
      </div>

      <section className={card}>
        <h2 className="mb-3 text-lg font-semibold">Expenses</h2>
        <ul className="divide-y divide-slate-100">
          {group.expenses.map((e) => (
            <li key={e.id} className="flex justify-between gap-3 py-2">
              <div>
                <p className="font-medium">{e.description}</p>
                <p className="text-sm text-slate-500">
                  Paid by {memberName(group, e.payerId)} · split between {e.shares.filter((s) => s.cents > 0).length}
                </p>
              </div>
              <span className="font-semibold tabular-nums">{formatCents(e.amountCents)}</span>
            </li>
          ))}
        </ul>
      </section>

      <AddExpenseForm group={group} onAdd={(expense) => addExpense(group.id, expense)} />
    </div>
  );
}
