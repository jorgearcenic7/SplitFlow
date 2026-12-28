import { formatCents } from "@splitflow/domain";
import { Pencil } from "lucide-react";
import { formatDay, groupTotal, memberName, memberShare, type Group, type GroupExpense } from "@/lib/groups";
import { iconButton, sectionTitle } from "./styles";

/** Phones show who paid and the visitor's share under the description instead of in their own columns. */
const WIDE = "@max-lg:hidden";

export function ExpensesCard({ group, persona, onEdit }: { group: Group; persona: string; onEdit: (expense: GroupExpense) => void }) {
  const isMember = group.members.some((m) => m.id === persona);
  if (group.expenses.length === 0) {
    return (
      <section className="col-span-full">
        <h2 className={`${sectionTitle} mb-3`}>Expenses</h2>
        <p className="text-muted">No expenses yet. Press Add expense to split the first one.</p>
      </section>
    );
  }
  return (
    <section className="col-span-full">
      <h2 className={`${sectionTitle} mb-3`}>Expenses</h2>
      <table className="w-full">
        <thead className="text-left text-sm text-muted *:*:pb-2.5 *:*:font-medium">
          <tr>
            <th scope="col">Expense</th>
            <th scope="col" className={WIDE}>Paid by</th>
            {isMember && <th scope="col" className={`${WIDE} text-right`}>Your share</th>}
            <th scope="col" className="text-right">Amount</th>
            <th scope="col"><span className="sr-only">Edit</span></th>
          </tr>
        </thead>
        <tbody className="align-baseline *:border-t *:border-line *:*:py-3">
          {group.expenses.map((e) => {
            const share = formatCents(e.shares.find((s) => s.memberId === persona)?.cents ?? 0);
            return (
              <tr key={e.id}>
                <td className="pr-3 break-words">
                  <span className="font-semibold">{e.description}</span>
                  <span className="block text-sm text-muted @max-lg:hidden">{formatDay(e.date)}</span>
                  <span className="block text-sm text-muted @lg:hidden">
                    {formatDay(e.date)}, {memberName(group, e.payerId)} paid{isMember && `, your share ${share}`}
                  </span>
                  {e.bankTxId && <span className="block text-sm text-owed">Imported from Tessel Bank</span>}
                </td>
                <td className={`${WIDE} text-muted`}>{memberName(group, e.payerId)}</td>
                {isMember && <td className={`${WIDE} text-right text-muted`}>{share}</td>}
                <td className="text-right font-semibold">{formatCents(e.amountCents)}</td>
                <td className="w-11 pl-1 align-middle">
                  <button type="button" onClick={() => onEdit(e)} aria-label={`Edit ${e.description}`} className={`${iconButton} -my-2 text-muted`}>
                    <Pencil aria-hidden="true" className="size-4.5" />
                  </button>
                </td>
              </tr>
            );
          })}
        </tbody>
        <tfoot className="border-t border-line font-semibold *:*:pt-3">
          <tr>
            <th scope="row" className="text-left">Total</th>
            <td className={WIDE} />
            {isMember && <td className={`${WIDE} text-right`}>{formatCents(memberShare(group, persona))}</td>}
            <td className="text-right">{formatCents(groupTotal(group))}</td>
            <td />
          </tr>
        </tfoot>
      </table>
    </section>
  );
}
