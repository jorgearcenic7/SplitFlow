import type { Cents } from "@splitflow/domain";
import type { AccountStatement } from "./bank";

/** A line of an account's statement. The amount is signed: negative when money leaves the account. */
export interface StatementLine {
  id: string;
  title: string;
  type: "Transfer" | "Card payment";
  /** The SplitFlow intent a transfer paid. */
  reference?: string;
  amountCents: Cents;
  date: Date;
}

/** An account's transfers and card payments in one list, newest first. A transfer names the other account's holder. */
export function statementLines(account: AccountStatement, all: AccountStatement[]): StatementLine[] {
  const transfers = account.entries.map((entry): StatementLine => {
    const other = all.find(({ id, entries }) => id !== account.id && entries.some(({ transferId }) => transferId === entry.transferId));
    return {
      id: entry.id,
      title: `Transfer ${entry.amountCents < 0 ? "to" : "from"} ${other?.holder ?? "another account"}`,
      type: "Transfer",
      reference: `SplitFlow intent ${entry.intentId}`,
      amountCents: entry.amountCents,
      date: entry.createdAt,
    };
  });
  const cardPayments = account.cardPayments.map((payment): StatementLine => ({
    id: payment.id,
    title: payment.description,
    type: "Card payment",
    amountCents: -payment.amountCents,
    date: payment.bookedAt,
  }));
  return [...transfers, ...cardPayments].sort((a, b) => b.date.getTime() - a.date.getTime());
}
