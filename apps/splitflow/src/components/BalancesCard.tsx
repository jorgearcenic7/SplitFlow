import { formatCents, suggestTransfers } from "@splitflow/domain";
import { ArrowRight } from "lucide-react";
import { groupBalances, memberName, type Group } from "@/lib/groups";
import { Avatar } from "./Avatar";
import { Balance } from "./Money";
import { card } from "./styles";

/** Grows from the middle: right when the member is owed money, left when they owe. */
function BalanceBar({ cents, maxCents }: { cents: number; maxCents: number }) {
  const width = `${maxCents === 0 ? 0 : (Math.abs(cents) / maxCents) * 50}%`;
  return (
    <div aria-hidden="true" className="relative h-2 rounded bg-sunken">
      <div className={`absolute inset-y-0 rounded ${cents > 0 ? "left-1/2 bg-owed" : "right-1/2 bg-owe"}`} style={{ width }} />
      <div className="absolute -inset-y-0.75 left-1/2 w-0.5 -translate-x-1/2 bg-muted" />
    </div>
  );
}

/** Who is up, who is down, and the payments that would settle the group. */
export function BalancesCard({ group, persona }: { group: Group; persona: string }) {
  const balances = groupBalances(group);
  const maxCents = Math.max(...[...balances.values()].map(Math.abs));
  const transfers = suggestTransfers(balances);

  return (
    <section className={`${card} flex flex-col gap-5`}>
      <h2 className="text-lg font-semibold">Balances</h2>
      <ul className="flex flex-col gap-4.5">
        {group.members.map((m) => {
          const cents = balances.get(m.id) ?? 0;
          return (
            <li key={m.id} className="flex items-center gap-3">
              <Avatar member={m} />
              <div className="flex grow flex-col gap-2">
                <div className="flex justify-between gap-3 font-medium">
                  <span>
                    {m.name}
                    {m.id === persona && " (you)"}
                  </span>
                  <Balance cents={cents} />
                </div>
                <BalanceBar cents={cents} maxCents={maxCents} />
              </div>
            </li>
          );
        })}
      </ul>
      <div className="mt-auto border-t border-line pt-4">
        {transfers.length === 0 ? (
          <p className="text-muted">Everyone is settled up.</p>
        ) : (
          <>
            <h3 className="text-[13px] text-muted">To settle up</h3>
            <ul className="mt-1 flex flex-col gap-1">
              {transfers.map((t) => (
                <li key={`${t.fromId}-${t.toId}`} className="flex items-center gap-2">
                  <ArrowRight aria-hidden="true" className="size-4 text-muted" />
                  <span>
                    {memberName(group, t.fromId)} pays {memberName(group, t.toId)}{" "}
                    <span className="font-semibold tabular-nums">{formatCents(t.cents)}</span>
                  </span>
                </li>
              ))}
            </ul>
          </>
        )}
      </div>
    </section>
  );
}
