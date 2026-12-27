import { formatCents, suggestTransfers, type MemberId } from "@splitflow/domain";
import { groupBalances, groupTotal, memberName, memberPaid, memberShare, type Group } from "./groups";
import { debtsOf, type Debt, type PaymentPlan } from "./settlement";

// What the agent reads. Every figure is worked out here and formatted as the page shows it, so the
// model only has to copy it.

export interface AgentState {
  member: MemberId;
  /** The visitor's position in each group, such as "owes €120.00". */
  groups: { id: string; name: string; you: string }[];
  debts: Debt[];
  /** The model has no clock, so the page says whether the plan can still be paid. */
  plan: (PaymentPlan & { expired: boolean }) | null;
}

export type GroupReport =
  | {
      ok: true;
      groupId: string;
      name: string;
      total: string;
      members: { name: string; isVisitor: boolean; paid: string; received: string; share: string; position: string }[];
      expenses: { description: string; amount: string; paidBy: string; shares: { name: string; amount: string }[]; bankTransactionId?: string }[];
      payments: { from: string; to: string; amount: string }[];
      toSettle: { from: string; to: string; amount: string }[];
    }
  | { ok: false; reason: string };

export function agentState(groups: readonly Group[], member: MemberId, plan: PaymentPlan | null, now = Date.now()): AgentState {
  return {
    member,
    groups: groups.map((group) => ({ id: group.id, name: group.name, you: position(group, member) })),
    debts: debtsOf(groups, member),
    plan: plan && { ...plan, expired: Date.parse(plan.expiresAt) <= now },
  };
}

/** A group's expenses, shares and payments, and how they lead to who owes whom. */
export function groupReport(groups: readonly Group[], visitor: MemberId, groupId: string): GroupReport {
  const group = groups.find((g) => g.id === groupId);
  if (!group) return { ok: false, reason: `There is no group "${groupId}".` };

  const transfer = ({ fromId, toId, cents }: { fromId: MemberId; toId: MemberId; cents: number }) => ({
    from: memberName(group, fromId),
    to: memberName(group, toId),
    amount: formatCents(cents),
  });
  return {
    ok: true,
    groupId,
    name: group.name,
    total: formatCents(groupTotal(group)),
    members: group.members.map(({ id, name }) => ({
      name,
      isVisitor: id === visitor,
      paid: formatCents(memberPaid(group, id)),
      received: formatCents(group.payments.reduce((sum, p) => sum + (p.toId === id ? p.cents : 0), 0)),
      share: formatCents(memberShare(group, id)),
      position: position(group, id),
    })),
    expenses: group.expenses.map((e) => ({
      description: e.description,
      amount: formatCents(e.amountCents),
      paidBy: memberName(group, e.payerId),
      shares: e.shares.map((s) => ({ name: memberName(group, s.memberId), amount: formatCents(s.cents) })),
      bankTransactionId: e.bankTxId,
    })),
    payments: group.payments.map(transfer),
    toSettle: suggestTransfers(groupBalances(group)).map(transfer),
  };
}

function position(group: Group, member: MemberId): string {
  const cents = groupBalances(group).get(member);
  if (cents === undefined) return "not a member";
  if (cents === 0) return "settled";
  return cents > 0 ? `is owed ${formatCents(cents)}` : `owes ${formatCents(-cents)}`;
}
