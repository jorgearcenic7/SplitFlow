import { formatCents, type MemberId } from "@splitflow/domain";
import type { Group } from "./groups";
import { planPayment } from "./settlement";

/** What the visitor reads before an agent's action runs: the question, its figures and what happens next. */
export interface ActionReview {
  title: string;
  figures: { label: string; value: string }[];
  note: string;
  confirmLabel: string;
}

/** An action of public/site-actions.js that asks first, with arguments the runtime has checked against its schema. */
export type ReviewedAction =
  | { action: "plan_payment"; arguments: { groupId: string; bankBalanceCents: number; reserveCents: number } }
  | { action: "import_expense"; arguments: { groupId: string; transactionId: string } };

/** Words an action for the visitor, with amounts computed here. null for an action it does not know. */
export function reviewAction(item: ReviewedAction, groups: readonly Group[], memberId: MemberId): ActionReview | null {
  switch (item.action) {
    case "plan_payment": {
      const quote = planPayment(groups, memberId, item.arguments);
      if (!quote.ok) {
        return { title: "Check this payment plan?", figures: [], note: quote.reason, confirmLabel: "Check plan" };
      }
      return {
        title: "Save this payment plan?",
        figures: [
          { label: `Pay ${quote.payToName} now`, value: formatCents(quote.paymentCents) },
          { label: "Pay later", value: formatCents(quote.remainingCents) },
          { label: "You keep in the bank", value: formatCents(quote.bankBalanceCents - quote.paymentCents) },
        ],
        note: "No money moves yet. You confirm the payment in Tessel Bank's window.",
        confirmLabel: "Save plan",
      };
    }
    case "import_expense": {
      const { groupId, transactionId } = item.arguments;
      const group = groups.find((g) => g.id === groupId);
      return {
        title: "Import this card payment?",
        figures: [
          { label: "Group", value: group?.name ?? groupId },
          { label: "Tessel Bank payment", value: transactionId },
        ],
        note: "SplitFlow reads the amount from Tessel Bank and splits it equally between the group's members. No money moves.",
        confirmLabel: "Import expense",
      };
    }
    default:
      return null;
  }
}
