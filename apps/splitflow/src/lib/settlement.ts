import { assertCents, formatCents, suggestTransfers, type Cents, type MemberId } from "@splitflow/domain";
import { BANK_PAYER, groupBalances, memberName, type Group } from "./groups";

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

/** Tessel Bank's answer to how much can be paid while keeping the reserve. It never gives the balance. */
export interface Payable {
  payableCents: Cents;
  reserveCents: Cents;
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
 * Plans how much of the member's largest debt in a group to pay now: what Tessel Bank says can be paid
 * while keeping the reserve, and never more than the debt.
 */
export function planPayment(
  groups: readonly Group[],
  memberId: MemberId,
  { groupId, payableCents, reserveCents }: { groupId: string } & Payable,
): QuoteResult {
  const debt = debtsOf(groups, memberId)
    .filter((d) => d.groupId === groupId)
    .sort((a, b) => b.debtCents - a.debtCents)[0];
  if (!debt) {
    return { ok: false, reason: `You owe nothing in the group "${groupId}".` };
  }

  if (memberId !== BANK_PAYER) {
    return { ok: false, reason: "Only Mario's Tessel Bank account pays in this demo. Open the Trip to Rome as Mario to try it." };
  }

  assertCents(payableCents);
  assertCents(reserveCents);
  const paymentCents = Math.min(debt.debtCents, payableCents);
  if (paymentCents === 0) {
    return {
      ok: false,
      reason: `Tessel Bank says nothing can be paid now while keeping ${formatCents(reserveCents)}.`,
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
