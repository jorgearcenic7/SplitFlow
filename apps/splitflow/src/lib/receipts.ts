import { assertCents, formatCents, splitByItems, type Cents, type MemberId, type Share } from "@splitflow/domain";
import { memberName, type Group, type NewExpense } from "./groups";

/** OpenReceipts' origin. tools/set-origins.mjs replaces it with OPENRECEIPTS_ORIGIN on deploy. */
export const OPENRECEIPTS_ORIGIN = "http://127.0.0.1:3002";

export interface ReceiptLine {
  lineId: string;
  description: string;
  cents: Cents;
}

export interface Receipt {
  receiptId: string;
  merchant: string;
  totalCents: Cents;
  lines: ReceiptLine[];
}

/** A receipt split by item, waiting on the page for the visitor to review and add it. Nothing is saved yet. */
export interface ReceiptDraft {
  groupId: string;
  receiptId: string;
  merchant: string;
  payerId: MemberId;
  totalCents: Cents;
  lines: (ReceiptLine & { memberIds: MemberId[] })[];
}

export type DraftResult = { ok: true; draft: ReceiptDraft } | { ok: false; reason: string };

/** Reads a synthetic receipt from OpenReceipts' public API. Amounts come from there, never from the assistant. */
export async function fetchReceipt(receiptId: string): Promise<Receipt> {
  const response = await fetch(new URL(`/api/v1/demo/receipts/${encodeURIComponent(receiptId)}`, OPENRECEIPTS_ORIGIN)).catch(() => {
    throw new Error("OpenReceipts is not available right now. Add the expense by hand instead.");
  });
  const body = await response.json().catch(() => null);
  if (!response.ok || !body?.receipt) {
    throw new Error(body?.error?.message ?? `OpenReceipts answered ${response.status}.`);
  }
  const r = body.receipt as {
    receipt_id: string;
    merchant: string;
    total_cents: number;
    lines: { line_id: string; description: string; line_total_cents: number }[];
  };
  // The receipt is another site's data: check that it adds up before any split is worked out from it.
  const amounts = r.lines.map((l) => l.line_total_cents);
  [r.total_cents, ...amounts].forEach((cents) => assertCents(cents));
  if (amounts.reduce((sum, cents) => sum + cents, 0) !== r.total_cents) {
    throw new Error("The receipt's lines do not add up to its total.");
  }
  return {
    receiptId: r.receipt_id,
    merchant: r.merchant,
    totalCents: r.total_cents,
    lines: r.lines.map((l) => ({ lineId: l.line_id, description: l.description, cents: l.line_total_cents })),
  };
}

/** How an expense says which receipt it came from. */
const receiptTag = (receiptId: string) => `(receipt ${receiptId})`;

/**
 * A draft that puts each receipt line on the members given for it. Lines left out are shared by
 * everyone, so the draft always covers the whole receipt; the visitor reviews it on the page.
 */
export function draftReceipt(
  group: Group,
  receipt: Receipt,
  payerId: MemberId,
  assignments: readonly { lineId: string; memberIds: readonly MemberId[] }[] = [],
): DraftResult {
  if (group.expenses.some((e) => e.description.endsWith(receiptTag(receipt.receiptId)))) {
    return { ok: false, reason: `Receipt ${receipt.receiptId} is already an expense in ${group.name}.` };
  }
  const memberIds = group.members.map((m) => m.id);
  if (!memberIds.includes(payerId)) {
    return { ok: false, reason: `"${payerId}" is not a member of ${group.name}.` };
  }
  const byLine = new Map(assignments.map((a) => [a.lineId, a.memberIds]));
  const unknownLine = assignments.find((a) => !receipt.lines.some((l) => l.lineId === a.lineId));
  if (unknownLine) {
    return { ok: false, reason: `Receipt ${receipt.receiptId} has no line "${unknownLine.lineId}".` };
  }
  const empty = assignments.find((a) => a.memberIds.length === 0);
  if (empty) {
    return { ok: false, reason: `Line "${empty.lineId}" needs at least one member.` };
  }
  const stranger = assignments.flatMap((a) => a.memberIds).find((id) => !memberIds.includes(id));
  if (stranger !== undefined) {
    return { ok: false, reason: `"${stranger}" is not a member of ${group.name}.` };
  }
  return {
    ok: true,
    draft: {
      groupId: group.id,
      receiptId: receipt.receiptId,
      merchant: receipt.merchant,
      payerId,
      totalCents: receipt.totalCents,
      lines: receipt.lines.map((l) => ({ ...l, memberIds: [...(byLine.get(l.lineId) ?? memberIds)] })),
    },
  };
}

/** Each member's share of the draft, worked out by packages/domain. Throws when a line has nobody. */
export function draftShares(group: Group, draft: ReceiptDraft): Share[] {
  return splitByItems(
    group.members.map((m) => m.id),
    draft.lines.map((l) => ({ cents: l.cents, memberIds: l.memberIds })),
  );
}

export function draftToExpense(group: Group, draft: ReceiptDraft): NewExpense {
  return {
    description: `${draft.merchant} ${receiptTag(draft.receiptId)}`,
    payerId: draft.payerId,
    amountCents: draft.totalCents,
    shares: draftShares(group, draft),
  };
}

/** What the assistant reports: every figure computed here, for the visitor to check on the page. */
export function draftSummary(group: Group, draft: ReceiptDraft) {
  return {
    ok: true as const,
    receiptId: draft.receiptId,
    total: formatCents(draft.totalCents),
    paidBy: memberName(group, draft.payerId),
    shares: draftShares(group, draft).map((s) => ({ member: memberName(group, s.memberId), share: formatCents(s.cents) })),
    note: "Shown on the group page as a draft. Nothing is saved until the visitor reviews it and presses Add expense.",
  };
}
