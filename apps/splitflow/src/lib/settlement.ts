import { formatCents, payableNow, proposeInstalments, suggestTransfers, type Cents, type Instalment, type MemberId } from "@splitflow/domain";
import { groupBalances, memberName, type Group } from "./groups";

export interface Debt {
  groupId: string;
  groupName: string;
  payToId: MemberId;
  payToName: string;
  debtCents: Cents;
  debt: string;
}

/** How much to pay now, computed in code. It becomes a PaymentPlan once SplitFlow saves its intent. */
export interface PaymentQuote {
  ok: true;
  groupId: string;
  payToId: MemberId;
  payToName: string;
  debtCents: Cents;
  paymentCents: Cents;
  remainingCents: Cents;
  reserveCents: Cents;
  summary: string;
}

/** A saved quote: OpenBank pays it by intent id and reads the amounts from SplitFlow, not from the request. */
export interface PaymentPlan extends PaymentQuote {
  intentId: string;
  expiresAt: string;
  bankRequest: string;
}

export type QuoteResult = PaymentQuote | { ok: false; reason: string };
export type PlanResult = PaymentPlan | { ok: false; reason: string };

/** What the member owes in each group: one suggested transfer per creditor. */
export function debtsOf(groups: readonly Group[], memberId: MemberId): Debt[] {
  return groups.flatMap((group) => {
    const balances = groupBalances(group);
    return suggestTransfers(balances)
      .filter((t) => t.fromId === memberId)
      .map((t) => ({
        groupId: group.id,
        groupName: group.name,
        payToId: t.toId,
        payToName: memberName(group, t.toId),
        debtCents: t.cents,
        debt: formatCents(t.cents),
      }));
  });
}

/**
 * Plans how much of the member's largest debt in a group to pay now without the bank balance
 * dropping below the reserve. The amount comes from payableNow, never from the assistant.
 */
export function planPayment(
  groups: readonly Group[],
  memberId: MemberId,
  { groupId, bankBalanceCents, reserveCents }: { groupId: string; bankBalanceCents: Cents; reserveCents: Cents },
): QuoteResult {
  const debt = debtsOf(groups, memberId)
    .filter((d) => d.groupId === groupId)
    .sort((a, b) => b.debtCents - a.debtCents)[0];
  if (!debt) {
    return { ok: false, reason: `You owe nothing in the group "${groupId}".` };
  }

  const paymentCents = payableNow(debt.debtCents, bankBalanceCents, reserveCents);
  if (paymentCents === 0) {
    return {
      ok: false,
      reason: `Your bank balance of ${formatCents(bankBalanceCents)} does not leave anything above the ${formatCents(reserveCents)} reserve, so nothing can be paid now.`,
    };
  }

  const remainingCents = debt.debtCents - paymentCents;
  return {
    ok: true,
    groupId,
    payToId: debt.payToId,
    payToName: debt.payToName,
    debtCents: debt.debtCents,
    paymentCents,
    remainingCents,
    reserveCents,
    summary: `Pay ${debt.payToName} ${formatCents(paymentCents)} now and ${formatCents(remainingCents)} later, keeping ${formatCents(reserveCents)} in the bank.`,
  };
}

/**
 * Instalments for what the member still owes in a group: after today's plan when there is one, else
 * the whole debt. A proposal shown on the page only: nobody has accepted it, nothing is saved.
 */
export interface SchedulePlan {
  ok: true;
  groupId: string;
  payToId: MemberId;
  payToName: string;
  totalCents: Cents;
  instalments: Instalment[];
  summary: string;
}

export type ScheduleResult = SchedulePlan | { ok: false; reason: string };

export function scheduleRemaining(
  groups: readonly Group[],
  memberId: MemberId,
  plan: PaymentPlan | null,
  { groupId, instalments, intervalDays, firstDate }: { groupId: string; instalments: number; intervalDays: number; firstDate: string },
): ScheduleResult {
  const debt = debtsOf(groups, memberId)
    .filter((d) => d.groupId === groupId)
    .sort((a, b) => b.debtCents - a.debtCents)[0];
  if (!debt) {
    return { ok: false, reason: `You owe nothing in the group "${groupId}".` };
  }
  const afterPlan = plan?.groupId === groupId && plan.payToId === debt.payToId;
  const totalCents = afterPlan ? plan.remainingCents : debt.debtCents;
  try {
    const parts = proposeInstalments(totalCents, instalments, firstDate, intervalDays);
    return {
      ok: true,
      groupId,
      payToId: debt.payToId,
      payToName: debt.payToName,
      totalCents,
      instalments: parts,
      summary: `Proposal: pay ${debt.payToName} ${formatCents(totalCents)}${afterPlan ? " left after today's payment" : ""} in ${parts.length} instalments: ${parts.map((p) => `${formatCents(p.cents)} on ${p.dueDate}`).join(", ")}. ${debt.payToName} has not accepted it and nothing is saved.`,
    };
  } catch (error) {
    return { ok: false, reason: (error as Error).message };
  }
}
