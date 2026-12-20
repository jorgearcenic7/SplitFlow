import { assertCents, type Cents } from "./money";
import type { MemberId, Share } from "./split";

export interface Expense {
  payerId: MemberId;
  amountCents: Cents;
  shares: readonly Share[];
}

/** Positive: the group owes this member. Negative: this member owes the group. */
export type Balances = Map<MemberId, Cents>;

export interface Transfer {
  fromId: MemberId;
  toId: MemberId;
  cents: Cents;
}

/** Money already paid from one member to another to settle a debt, such as a bank transfer. */
export type Payment = Transfer;

export function computeBalances(
  memberIds: readonly MemberId[],
  expenses: readonly Expense[],
  payments: readonly Payment[] = [],
): Balances {
  const balances: Balances = new Map(memberIds.map((id) => [id, 0]));
  const add = (id: MemberId, cents: Cents) => {
    const current = balances.get(id);
    if (current === undefined) throw new Error(`Unknown member: ${id}`);
    balances.set(id, current + cents);
  };

  for (const { payerId, amountCents, shares } of expenses) {
    assertCents(amountCents);
    const sharesTotal = shares.reduce((sum, { cents }) => sum + cents, 0);
    if (sharesTotal !== amountCents) {
      throw new Error(`Expense shares add up to ${sharesTotal} cents, expected ${amountCents}`);
    }
    add(payerId, amountCents);
    shares.forEach(({ memberId, cents }) => add(memberId, -cents));
  }
  // A payment settles part of a debt: the payer owes that much less, the payee is owed that much less.
  for (const { fromId, toId, cents } of payments) {
    assertCents(cents);
    add(fromId, cents);
    add(toId, -cents);
  }
  return balances;
}

/**
 * Turns balances into transfers by repeatedly matching the largest debtor with the largest
 * creditor. Ties keep member order, so the same balances always give the same transfers.
 */
export function suggestTransfers(balances: Balances): Transfer[] {
  const entries = [...balances].map(([id, cents], index) => ({ id, cents, index }));
  const order = (a: { cents: number; index: number }, b: { cents: number; index: number }) =>
    b.cents - a.cents || a.index - b.index;
  const creditors = entries.filter((e) => e.cents > 0).map((e) => ({ ...e }));
  const debtors = entries.filter((e) => e.cents < 0).map((e) => ({ ...e, cents: -e.cents }));

  const transfers: Transfer[] = [];
  for (;;) {
    creditors.sort(order);
    debtors.sort(order);
    const creditor = creditors.find((c) => c.cents > 0);
    const debtor = debtors.find((d) => d.cents > 0);
    if (!creditor || !debtor) break;
    const cents = Math.min(creditor.cents, debtor.cents);
    transfers.push({ fromId: debtor.id, toId: creditor.id, cents });
    creditor.cents -= cents;
    debtor.cents -= cents;
  }
  return transfers;
}

/** How much can be paid now without the bank balance dropping below the reserve. */
export function payableNow(debt: Cents, bankBalance: Cents, reserve: Cents): Cents {
  [debt, bankBalance, reserve].forEach((value) => assertCents(value));
  return Math.min(debt, Math.max(0, bankBalance - reserve));
}
