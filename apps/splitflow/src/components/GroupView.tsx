"use client";

import { formatCents } from "@splitflow/domain";
import { Check, Plus } from "lucide-react";
import { notFound } from "next/navigation";
import { useState } from "react";
import { AddExpenseDialog } from "@/components/AddExpenseDialog";
import { askAssistant } from "@/components/Assistant";
import { AvatarStack } from "@/components/Avatar";
import { BalancesCard } from "@/components/BalancesCard";
import { ExpensesCard } from "@/components/ExpensesCard";
import { GroupCover } from "@/components/GroupCover";
import { LoadState } from "@/components/LoadState";
import { balanceLabel, BigAmount } from "@/components/Money";
import { PlanCard } from "@/components/PlanCard";
import { card, primaryButton, secondaryButton } from "@/components/styles";
import { groupBalances, groupTotal, memberName, type Group } from "@/lib/groups";
import { useStore } from "@/lib/store";

const DEMO_RESERVE_EUROS = 30;

interface Message {
  text: string;
  failed?: boolean;
}

export function GroupView({ groupId }: { groupId: string }) {
  const { groups, loadError, reload, persona, plan, addExpense, reconcilePlan } = useStore();
  const [checking, setChecking] = useState(false);
  const [message, setMessage] = useState<Message | null>(null);
  const [adding, setAdding] = useState(false);
  if (!groups) return <LoadState error={loadError} onRetry={reload} />;
  const group = groups.find((g) => g.id === groupId);
  if (!group) notFound();

  const verifyPayment = async () => {
    setChecking(true);
    try {
      const status = await reconcilePlan();
      setMessage({
        text: status === "paid" ? "OpenBank confirmed the payment. Balances are updated." : "OpenBank has no payment for this plan yet. Confirm it in OpenBank's window, then check again.",
      });
    } catch (error) {
      setMessage({ text: (error as Error).message, failed: true });
    } finally {
      setChecking(false);
    }
  };

  const mine = groupBalances(group).get(persona) ?? 0;
  const groupPlan = plan?.groupId === group.id ? plan : null;

  return (
    <div className="flex flex-col gap-5">
      <section className="overflow-hidden rounded-3xl bg-surface">
        <GroupCover groupId={group.id} className="h-28" />
        <div className="flex flex-wrap items-end justify-between gap-5 p-5 sm:p-6">
          <div className="flex flex-col gap-4">
            <div className="flex flex-wrap items-center gap-x-3.5 gap-y-2">
              <h1 className="text-2xl font-semibold tracking-tight">{group.name}</h1>
              <AvatarStack members={group.members} />
              <p className="text-sm text-muted">{formatCents(groupTotal(group))} spent</p>
            </div>
            <div className="flex flex-col gap-2">
              <p className="text-muted">{balanceLabel(mine)}</p>
              <BigAmount cents={Math.abs(mine)} />
            </div>
          </div>
          <div className="flex w-full flex-wrap gap-2.5 sm:w-auto">
            {mine < 0 && (
              <button
                type="button"
                onClick={() =>
                  askAssistant(
                    `Plan my payment for the group ${group.name} (id ${group.id}) with OpenBank, keeping ${DEMO_RESERVE_EUROS} euros in the bank.`,
                  )
                }
                className={`${primaryButton} grow`}
              >
                Pay with OpenBank
              </button>
            )}
            <button type="button" onClick={() => setAdding(true)} className={`${secondaryButton} grow`}>
              <Plus aria-hidden="true" className="size-4.5" />
              Add expense
            </button>
          </div>
        </div>
      </section>

      {message && (
        <p role={message.failed ? "alert" : "status"} className={`${card} ${message.failed ? "text-owe" : ""}`}>
          {message.text}
        </p>
      )}

      <div className={`grid gap-5 ${groupPlan ? "@2xl:grid-cols-2" : ""}`}>
        {groupPlan && (
          <PlanCard
            plan={groupPlan}
            checking={checking}
            onSend={() => askAssistant("Pay the planned payment with OpenBank.")}
            onVerify={verifyPayment}
          />
        )}
        <BalancesCard group={group} persona={persona} />
      </div>

      <PaymentsCard group={group} />
      <ExpensesCard group={group} persona={persona} />

      {adding && (
        <AddExpenseDialog
          group={group}
          onAdd={async (expense) => {
            await addExpense(group.id, expense);
            setMessage({ text: `Added “${expense.description}”. Balances are updated.` });
          }}
          onClose={() => setAdding(false)}
        />
      )}
    </div>
  );
}

function PaymentsCard({ group }: { group: Group }) {
  if (group.payments.length === 0) return null;
  return (
    <section className={card}>
      <h2 className="mb-3 text-lg font-semibold">Paid through OpenBank</h2>
      <ul className="flex flex-col gap-3">
        {group.payments.map((p, index) => (
          <li key={index} className="flex items-center gap-3">
            <span className="flex size-11 shrink-0 items-center justify-center rounded-full bg-owed-soft">
              <Check aria-hidden="true" className="size-5.5 text-owed" />
            </span>
            <span>
              {memberName(group, p.fromId)} paid {memberName(group, p.toId)}{" "}
              <span className="font-semibold tabular-nums">{formatCents(p.cents)}</span>
            </span>
          </li>
        ))}
      </ul>
    </section>
  );
}
