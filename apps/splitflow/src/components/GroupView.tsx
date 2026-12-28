"use client";

import { formatCents, suggestTransfers } from "@splitflow/domain";
import { Check } from "lucide-react";
import { notFound } from "next/navigation";
import { Suspense, useState } from "react";
import { AgentLog } from "@/components/AgentLog";
import { askAssistant, useAssistantBusy } from "@/components/Assistant";
import { BalancesCard } from "@/components/BalancesCard";
import { ExpenseDialog } from "@/components/ExpenseDialog";
import { ExpensesCard } from "@/components/ExpensesCard";
import { LoadState } from "@/components/LoadState";
import { balanceLabel, BigAmount } from "@/components/Money";
import { PlanCard } from "@/components/PlanCard";
import { Statement } from "@/components/Statement";
import { TrapCard } from "@/components/TrapCard";
import { card, primaryButton, secondaryButton, sectionTitle } from "@/components/styles";
import { BANK_PAYER, DEMO_RESERVE_CENTS, groupBalances, groupTotal, memberName, memberPaid, memberShare, type Group, type GroupExpense } from "@/lib/groups";
import { useStore } from "@/lib/store";
import { TOUR_GROUP, TOUR_PERSONA } from "@/lib/tour";

interface Message {
  text: string;
  failed?: boolean;
}

export function GroupView({ groupId, openbankOrigin }: { groupId: string; openbankOrigin: string }) {
  const { groups, loadError, reload, persona, plan, addExpense, updateExpense, deleteExpense, reconcilePlan } = useStore();
  const assistantBusy = useAssistantBusy();
  const [checking, setChecking] = useState(false);
  const [message, setMessage] = useState<Message | null>(null);
  /** The expense in the open dialog, "new" for a blank one. */
  const [editing, setEditing] = useState<GroupExpense | "new" | null>(null);
  if (!groups) return <LoadState error={loadError} onRetry={reload} />;
  const group = groups.find((g) => g.id === groupId);
  if (!group) notFound();

  const verifyPayment = async () => {
    setChecking(true);
    try {
      const status = await reconcilePlan();
      setMessage({
        text: status === "paid" ? "Tessel Bank confirmed the payment. Balances are updated." : "Tessel Bank has no payment for this plan yet. Confirm it in Tessel Bank's window, then check again.",
      });
    } catch (error) {
      setMessage({ text: (error as Error).message, failed: true });
    } finally {
      setChecking(false);
    }
  };

  const requestPlan = () =>
    askAssistant(`Plan my payment for the group ${group.name} (id ${group.id}) with Tessel Bank, keeping ${DEMO_RESERVE_CENTS / 100} euros in the bank.`);

  const balances = groupBalances(group);
  const mine = balances.get(persona) ?? 0;
  const [debt, ...otherDebts] = suggestTransfers(balances).filter((t) => t.fromId === persona);
  const label = debt && otherDebts.length === 0 ? `You owe ${memberName(group, debt.toId)}` : balanceLabel(mine);
  const groupPlan = plan?.groupId === group.id ? plan : null;
  // Once Mario has paid, nothing is left above the reserve, so the trap would show €0.
  const canTrick = group.id === TOUR_GROUP && persona === TOUR_PERSONA && mine < 0 && group.payments.length === 0;

  return (
    <div className="grid grid-cols-[minmax(0,1fr)] gap-x-11 gap-y-8 @xl:grid-cols-2">
      <Statement
        figures={[
          { label: "Group total", value: formatCents(groupTotal(group)) },
          { label: "Your share", value: formatCents(memberShare(group, persona)) },
          { label: "You paid", value: formatCents(memberPaid(group, persona)) },
        ]}
      >
        <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
          <h1 className="text-[26px] leading-tight font-semibold tracking-[-0.015em]">{group.name}</h1>
          <p className="text-sm text-muted">{group.members.map((m) => m.name).join(", ")}</p>
        </div>
        <div className="flex flex-wrap items-end justify-between gap-x-4 gap-y-5">
          <div className="flex flex-col gap-1">
            <p className="text-muted">{label}</p>
            <BigAmount cents={Math.abs(mine)} />
          </div>
          <div className="flex w-full gap-2 @lg:w-auto">
            <button type="button" onClick={() => setEditing("new")} className={`${secondaryButton} grow`}>
              Add expense
            </button>
            {mine < 0 && persona === BANK_PAYER && (
              <button type="button" data-tour="pay" onClick={requestPlan} className={`${groupPlan ? secondaryButton : primaryButton} grow`}>
                Pay with Tessel Bank
              </button>
            )}
          </div>
        </div>
        {mine < 0 && persona !== BANK_PAYER && (
          <p className="text-[15px] text-muted">Only Mario&apos;s Tessel Bank account pays in this demo. Open the Trip to Rome as Mario to try it.</p>
        )}
      </Statement>

      {message && (
        <p role={message.failed ? "alert" : "status"} className={`${card} col-span-full ${message.failed ? "text-owe" : ""}`}>
          {message.text}
        </p>
      )}

      {groupPlan && (
        <PlanCard
          plan={groupPlan}
          checking={checking}
          assistantBusy={assistantBusy}
          onSend={() => askAssistant("Pay the planned payment with Tessel Bank.")}
          onVerify={verifyPayment}
        />
      )}
      <PaymentsCard group={group} />
      {canTrick && (
        <Suspense>
          <TrapCard groupId={group.id} openbankOrigin={openbankOrigin} plan={groupPlan} assistantBusy={assistantBusy} onPay={requestPlan} />
        </Suspense>
      )}
      <ExpensesCard group={group} persona={persona} onEdit={setEditing} />
      <BalancesCard group={group} persona={persona} />
      <AgentLog />

      {editing === "new" && (
        <ExpenseDialog
          group={group}
          onSave={async (expense) => {
            await addExpense(group.id, expense);
            setMessage({ text: `Added “${expense.description}”. Balances are updated.` });
          }}
          onClose={() => setEditing(null)}
        />
      )}
      {editing && editing !== "new" && (
        <ExpenseDialog
          group={group}
          expense={editing}
          onSave={async (expense) => {
            await updateExpense(group.id, editing.id, expense);
            setMessage({ text: `Saved “${expense.description}”. Balances are updated.` });
          }}
          onDelete={async () => {
            await deleteExpense(group.id, editing.id);
            setMessage({ text: `Deleted “${editing.description}”. Balances are updated.` });
          }}
          onClose={() => setEditing(null)}
        />
      )}
    </div>
  );
}

function PaymentsCard({ group }: { group: Group }) {
  if (group.payments.length === 0) return null;
  return (
    <section className="col-span-full">
      <h2 className={`${sectionTitle} mb-3`}>Paid through Tessel Bank</h2>
      <ul className="flex flex-col gap-3">
        {group.payments.map((p, index) => (
          <li key={index} className="flex items-center gap-3">
            <span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-owed-soft">
              <Check aria-hidden="true" className="size-4.5 text-owed" />
            </span>
            <span>
              {memberName(group, p.fromId)} paid {memberName(group, p.toId)}{" "}
              <span className="font-bold">{formatCents(p.cents)}</span>
            </span>
          </li>
        ))}
      </ul>
    </section>
  );
}
