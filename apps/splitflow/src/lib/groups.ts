import { computeBalances, splitEqually, type Balances, type Cents, type Expense, type MemberId, type Payment } from "@splitflow/domain";

export interface Member {
  id: MemberId;
  name: string;
}

export interface GroupExpense extends Expense {
  id: string;
  description: string;
  /** The Tessel Bank transaction it was imported from, if any. */
  bankTxId?: string;
}

/** An expense before SplitFlow saves it and gives it an id. */
export type NewExpense = Omit<GroupExpense, "id" | "bankTxId">;

export interface Group {
  id: string;
  name: string;
  /** Increments with every expense. */
  version: number;
  members: Member[];
  expenses: GroupExpense[];
  /** Payments the bank confirmed, which settle part of the debts. */
  payments: Payment[];
}

const romeMembers: Member[] = [
  { id: "jorge", name: "Jorge" },
  { id: "gonzalo", name: "Gonzalo" },
  { id: "mario", name: "Mario" },
];
const romeIds = romeMembers.map((m) => m.id);

const flatMembers = romeMembers.slice(0, 2);
const flatIds = flatMembers.map((m) => m.id);

function demoExpense(id: string, description: string, payerId: MemberId, amountCents: number, ids: MemberId[]) {
  return { id, description, payerId, amountCents, shares: splitEqually(amountCents, ids) };
}

/** What the demo keeps in Mario's bank account. */
export const DEMO_RESERVE_CENTS: Cents = 3000;

/** Synthetic demo data, seeded into the database: the Rome trip from the demo script (€720, €240 each). */
export const DEMO_GROUPS: Group[] = [
  {
    id: "rome",
    name: "Trip to Rome",
    version: 0,
    members: romeMembers,
    expenses: [
      demoExpense("rome-hotel", "Hotel, 2 nights", "jorge", 36000, romeIds),
      demoExpense("rome-dinners", "Dinners", "gonzalo", 24000, romeIds),
      demoExpense("rome-museums", "Vatican Museums tickets", "mario", 12000, romeIds),
    ],
    payments: [],
  },
  {
    id: "flat",
    name: "Shared flat",
    version: 0,
    members: flatMembers,
    expenses: [
      demoExpense("flat-groceries", "Groceries", "gonzalo", 8640, flatIds),
      demoExpense("flat-internet", "Internet, December", "jorge", 3999, flatIds),
    ],
    payments: [],
  },
];

export function memberName(group: Group, id: MemberId): string {
  return group.members.find((m) => m.id === id)?.name ?? id;
}

export function groupTotal(group: Group): number {
  return group.expenses.reduce((sum, e) => sum + e.amountCents, 0);
}

/** The member's part of every expense. */
export function memberShare(group: Group, id: MemberId): Cents {
  return group.expenses.flatMap((e) => e.shares).reduce((sum, s) => sum + (s.memberId === id ? s.cents : 0), 0);
}

/** What the member has paid: expenses for the group and confirmed payments to other members. */
export function memberPaid(group: Group, id: MemberId): Cents {
  const expenses = group.expenses.reduce((sum, e) => sum + (e.payerId === id ? e.amountCents : 0), 0);
  return group.payments.reduce((sum, p) => sum + (p.fromId === id ? p.cents : 0), expenses);
}

/** Who owes whom in the group, after expenses and confirmed payments. */
export function groupBalances(group: Group): Balances {
  return computeBalances(
    group.members.map((m) => m.id),
    group.expenses,
    group.payments,
  );
}

/** What the member is owed and what they owe, added up over their groups. */
export function memberTotals(groups: readonly Group[], id: MemberId): { owedCents: Cents; oweCents: Cents } {
  const balances = groups.map((group) => groupBalances(group).get(id) ?? 0);
  const sum = (values: Cents[]) => values.reduce((total, value) => total + value, 0);
  return { owedCents: sum(balances.filter((b) => b > 0)), oweCents: -sum(balances.filter((b) => b < 0)) || 0 };
}
