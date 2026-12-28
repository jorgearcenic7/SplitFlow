import { splitEqually } from "@splitflow/domain";
import { and, eq } from "drizzle-orm";
import type { Db } from "@/db/client";
import { bankImports } from "@/db/schema";
import { addExpense, findGroup, getGroup } from "./group-repository";
import type { Group } from "./groups";
import { lookupTransaction, type TransactionLookup } from "./openbank";

export type ImportResult =
  | { status: "imported" | "duplicate"; group: Group }
  | { status: "refused"; code: "NOT_FOUND" | "RULE_BROKEN" | "UNAVAILABLE"; message: string };

/**
 * Imports a Tessel Bank card payment as an expense split equally between the group's members. The payer,
 * description and amount come from Tessel Bank's backend (S2S), never from the browser or a model, and a
 * transaction is imported at most once per demo session.
 */
export async function importBankTransaction(
  db: Db,
  sessionId: string,
  groupSlug: string,
  transactionId: string,
  lookup: (transactionId: string) => Promise<TransactionLookup> = lookupTransaction,
): Promise<ImportResult> {
  const found = await findGroup(db, sessionId, groupSlug);
  if (!found) {
    return { status: "refused", code: "NOT_FOUND", message: `There is no group "${groupSlug}".` };
  }
  const duplicate = async (): Promise<ImportResult> => ({ status: "duplicate", group: (await getGroup(db, sessionId, groupSlug))! });

  const [imported] = await db
    .select({ expenseId: bankImports.expenseId })
    .from(bankImports)
    .where(and(eq(bankImports.sessionId, sessionId), eq(bankImports.provider, "openbank"), eq(bankImports.externalTxId, transactionId)));
  if (imported) {
    return duplicate();
  }

  const result = await lookup(transactionId);
  if (!result.ok) {
    return result.code === "NOT_FOUND"
      ? { status: "refused", code: "NOT_FOUND", message: "Tessel Bank has no such transaction." }
      : { status: "refused", code: "UNAVAILABLE", message: "Tessel Bank could not be reached. Nothing was imported; try again." };
  }
  const { transaction } = result;
  if (transaction.id !== transactionId || transaction.currency !== "EUR" || transaction.amountCents <= 0) {
    return { status: "refused", code: "RULE_BROKEN", message: "Only EUR card payments can be imported." };
  }

  const saved = await addExpense(
    db,
    sessionId,
    groupSlug,
    {
      description: transaction.description,
      date: transaction.date,
      payerId: transaction.memberId,
      amountCents: transaction.amountCents,
      shares: splitEqually(transaction.amountCents, found.group.members.map((m) => m.id)),
    },
    { provider: "openbank", externalTxId: transaction.id },
  );
  if (saved.ok) {
    return { status: "imported", group: saved.group };
  }
  return saved.code === "DUPLICATE" ? duplicate() : { status: "refused", code: saved.code, message: saved.message };
}
