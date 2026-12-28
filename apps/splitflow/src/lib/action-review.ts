import { formatCents, type MemberId } from "@splitflow/domain";
import type { Group } from "./groups";
import { planPayment, type Payable } from "./settlement";

/** What the visitor reads before an agent's action runs: the question, its figures and what happens next. */
export interface ActionReview {
  title: string;
  figures: { label: string; value: string }[];
  note: string;
  confirmLabel: string;
}

/** An action of public/site-actions.js that asks first, with arguments the runtime has checked against its schema. */
export type ReviewedAction =
  | { action: "plan_payment"; arguments: { groupId: string } }
  | { action: "import_expense"; arguments: { groupId: string; transactionId: string } };

/** Why a plan stops when the bank was not asked in the same message, or was asked with another reserve. */
export const NOT_ASKED = { ok: false, reason: "Tessel Bank has not said how much can be paid while keeping your reserve, so nothing was planned." } as const;

const groupFigure = (groups: readonly Group[], groupId: string) => ({ label: "Group", value: groups.find((g) => g.id === groupId)?.name ?? groupId });

/** Words an action for the visitor, with amounts computed here. null for an action it does not know. */
export function reviewAction(item: ReviewedAction, groups: readonly Group[], memberId: MemberId, payable: Payable | null): ActionReview | null {
  switch (item.action) {
    case "plan_payment": {
      const quote = payable ? planPayment(groups, memberId, { ...item.arguments, ...payable }) : NOT_ASKED;
      if (!quote.ok) {
        return { title: "Check this payment plan?", figures: [groupFigure(groups, item.arguments.groupId)], note: quote.reason, confirmLabel: "Check plan" };
      }
      return {
        title: "Save this payment plan?",
        figures: [
          { label: `Pay ${quote.payToName} now`, value: formatCents(quote.paymentCents) },
          { label: "Pay later", value: formatCents(quote.remainingCents) },
          { label: "You keep at least", value: formatCents(quote.reserveCents) },
        ],
        note: "No money moves yet. You confirm the payment in Tessel Bank's window.",
        confirmLabel: "Save plan",
      };
    }
    case "import_expense": {
      return {
        title: "Import this card payment?",
        figures: [
          groupFigure(groups, item.arguments.groupId),
          { label: "Tessel Bank payment", value: item.arguments.transactionId },
        ],
        note: "SplitFlow reads the amount from Tessel Bank and splits it equally between the group's members. No money moves.",
        confirmLabel: "Import expense",
      };
    }
    default:
      return null;
  }
}
