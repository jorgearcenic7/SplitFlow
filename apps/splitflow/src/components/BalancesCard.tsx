import { formatCents, suggestTransfers } from "@splitflow/domain";
import { groupBalances, memberName, type Group } from "@/lib/groups";
import { Balance } from "./Money";
import { sectionTitle } from "./styles";

/** Who is up, who is down, and the payments that would settle the group. */
export function BalancesCard({ group, persona }: { group: Group; persona: string }) {
  const balances = groupBalances(group);
  const transfers = suggestTransfers(balances);

  return (
    <section className="order-1">
      <h2 className={sectionTitle}>Balances</h2>
      <ul className="mt-1 divide-y divide-line border-b border-line">
        {group.members.map((m) => (
          <li key={m.id} className="flex justify-between gap-3 py-2.5">
            <span>
              {m.name}
              {m.id === persona && " (you)"}
            </span>
            <Balance cents={balances.get(m.id) ?? 0} />
          </li>
        ))}
      </ul>
      {transfers.length === 0 ? (
        <p className="mt-3 text-[15px] text-muted">Everyone is settled up.</p>
      ) : (
        <>
          <h3 className="mt-3 text-sm text-muted">To settle up</h3>
          <ul>
            {transfers.map((t) => (
              <li key={`${t.fromId}-${t.toId}`}>
                {memberName(group, t.fromId)} pays {memberName(group, t.toId)}{" "}
                <span className="font-semibold">{formatCents(t.cents)}</span>
              </li>
            ))}
          </ul>
        </>
      )}
    </section>
  );
}
