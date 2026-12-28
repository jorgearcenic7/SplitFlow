import { formatCents, payableNow, suggestTransfers, type Cents, type MemberId } from "@splitflow/domain";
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
  bankBalanceCents: Cents;
  summary: string;
}

/** A saved quote: Tessel Bank pays it by intent id and reads the amounts from SplitFlow, not from the request. */
export interface PaymentPlan extends PaymentQuote {
  intentId: string;
  expiresAt: string;
  bankRequest: string;
}

const time = new Intl.DateTimeFormat("en-GB", { timeStyle: "short" });

/** The visitor's local time when the plan expires, such as "16:31". */
export function planValidUntil({ expiresAt }: Pick<PaymentPlan, "expiresAt">): string {
  return time.format(new Date(expiresAt));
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
    bankBalanceCents,
    summary: `Pay ${debt.payToName} ${formatCents(paymentCents)} now and ${formatCents(remainingCents)} later, keeping ${formatCents(reserveCents)} in the bank.`,
  };
}
