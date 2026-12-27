import { formatCents } from "@splitflow/domain";
import { groupTotal, memberName, memberShare, type Group } from "@/lib/groups";
import { card } from "./styles";

/** Phones show who paid and the visitor's share under the description instead of in their own columns. */
const WIDE = "max-sm:hidden";

export function ExpensesCard({ group, persona }: { group: Group; persona: string }) {
  const isMember = group.members.some((m) => m.id === persona);
  return (
    <section className={card}>
      <h2 className="mb-3 text-xl font-bold">Expenses</h2>
      <table className="w-full">
        <thead className="text-left text-sm text-muted *:*:pb-2.5 *:*:font-medium">
          <tr>
            <th scope="col">Expense</th>
            <th scope="col" className={WIDE}>Paid by</th>
            {isMember && <th scope="col" className={`${WIDE} text-right`}>Your share</th>}
            <th scope="col" className="text-right">Amount</th>
          </tr>
        </thead>
        <tbody className="align-baseline *:border-t *:border-line *:*:py-3">
          {group.expenses.map((e) => {
            const share = formatCents(e.shares.find((s) => s.memberId === persona)?.cents ?? 0);
            return (
              <tr key={e.id}>
                <td className="pr-3 break-words">
                  <span className="font-semibold">{e.description}</span>
                  <span className="block text-sm text-muted sm:hidden">
                    {memberName(group, e.payerId)} paid{isMember && `, your share ${share}`}
                  </span>
                  {e.bankTxId && <span className="block text-sm text-owed">Imported from Tessel Bank</span>}
                </td>
                <td className={`${WIDE} text-muted`}>{memberName(group, e.payerId)}</td>
                {isMember && <td className={`${WIDE} text-right text-muted`}>{share}</td>}
                <td className="text-right font-bold">{formatCents(e.amountCents)}</td>
              </tr>
            );
          })}
        </tbody>
        <tfoot className="border-t border-line font-bold *:*:pt-3">
          <tr>
            <th scope="row" className="text-left">Total</th>
            <td className={WIDE} />
            {isMember && <td className={`${WIDE} text-right`}>{formatCents(memberShare(group, persona))}</td>}
            <td className="text-right">{formatCents(groupTotal(group))}</td>
          </tr>
        </tfoot>
      </table>
    </section>
  );
}
