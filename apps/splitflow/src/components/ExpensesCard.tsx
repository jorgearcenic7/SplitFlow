import { formatCents } from "@splitflow/domain";
import { BedDouble, Car, Receipt, ShoppingBasket, Ticket, Utensils, Wifi, type LucideIcon } from "lucide-react";
import { memberName, type Group } from "@/lib/groups";
import { card } from "./styles";

/** Expenses have no category, so the icon comes from the description. The first match wins. */
const ICONS: [RegExp, LucideIcon][] = [
  [/hotel|night|hostel/i, BedDouble],
  [/dinner|lunch|restaurant|trattoria|pizz/i, Utensils],
  [/grocer|supermarket/i, ShoppingBasket],
  [/museum|ticket/i, Ticket],
  [/taxi|cab|car\b/i, Car],
  [/internet|wifi/i, Wifi],
];

function ExpenseIcon({ description }: { description: string }) {
  const Icon = ICONS.find(([pattern]) => pattern.test(description))?.[1] ?? Receipt;
  return (
    <span className="flex size-11 shrink-0 items-center justify-center rounded-2xl bg-sunken">
      <Icon aria-hidden="true" className="size-5.5" strokeWidth={1.8} />
    </span>
  );
}

export function ExpensesCard({ group, persona }: { group: Group; persona: string }) {
  const isMember = group.members.some((m) => m.id === persona);
  return (
    <section className={card}>
      <h2 className="mb-2 text-lg font-semibold">Expenses</h2>
      <ul className="divide-y divide-line">
        {group.expenses.map((e) => (
          <li key={e.id} className="flex items-center gap-3 py-3">
            <ExpenseIcon description={e.description} />
            <div className="min-w-0 grow break-words">
              <p className="font-medium">{e.description}</p>
              <p className="text-[13px] text-muted">
                Paid by {memberName(group, e.payerId)}
                <span className="max-sm:hidden"> · split between {e.shares.filter((s) => s.cents > 0).length}</span>
                {e.bankTxId && " · imported from OpenBank"}
              </p>
            </div>
            <div className="shrink-0 text-right">
              <p className="font-semibold tabular-nums">{formatCents(e.amountCents)}</p>
              {isMember && (
                <p className="text-[13px] text-muted tabular-nums">
                  Your share {formatCents(e.shares.find((s) => s.memberId === persona)?.cents ?? 0)}
                </p>
              )}
            </div>
          </li>
        ))}
      </ul>
    </section>
  );
}
