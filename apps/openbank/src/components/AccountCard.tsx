import { formatCents } from "@splitflow/domain";
import type { AccountStatement } from "@/lib/bank";
import type { StatementLine } from "@/lib/statement";
import { Tiles } from "./Tiles";

const TONES = {
  pine: { head: "bg-pine text-white", quiet: "text-pine-muted", tiles: "text-jade" },
  mint: { head: "bg-mint", quiet: "text-ink/75", tiles: "text-glaze" },
};

/** An account's balance and its statement. The two tiles line up with the ones of the account next to it. */
export function AccountCard({ account, lines, tone }: { account: AccountStatement; lines: StatementLine[]; tone: keyof typeof TONES }) {
  const { head, quiet, tiles } = TONES[tone];
  const titleId = `${account.id}-title`;

  return (
    <section aria-labelledby={titleId} className="row-span-2 grid grid-rows-subgrid gap-1">
      <div className={`flex flex-col gap-4 p-5 sm:p-7 ${head}`}>
        <div className="flex flex-wrap items-baseline justify-between gap-x-4">
          <h2 id={titleId} className="text-lg font-semibold">
            {account.holder}
          </h2>
          <p className={`text-sm ${quiet}`}>Account ending {account.id.slice(-4)}</p>
        </div>
        <p className="display text-5xl tabular-nums sm:text-6xl">{formatCents(account.balanceCents)}</p>
        <div className={tiles}>
          <Tiles cents={account.balanceCents} />
        </div>
      </div>

      <div className="bg-surface p-5 sm:p-7">
        <h3 className="font-semibold">Transactions</h3>
        {lines.length === 0 ? (
          <p className="mt-3 text-muted">Nothing yet. Payments confirmed at Tessel Bank show up here.</p>
        ) : (
          <ul className="mt-2 divide-y divide-line">
            {lines.map((line) => (
              <li key={line.id} className="flex justify-between gap-4 py-3">
                <div className="min-w-0">
                  <p className="font-medium">{line.title}</p>
                  <p className="text-sm break-words text-muted">
                    {line.date.toLocaleDateString("en-IE", { day: "numeric", month: "short" })}, {line.detail}
                  </p>
                </div>
                <p className={`font-semibold whitespace-nowrap tabular-nums ${line.amountCents > 0 ? "text-glaze" : ""}`}>
                  {line.amountCents > 0 && "+"}
                  {formatCents(line.amountCents)}
                </p>
              </li>
            ))}
          </ul>
        )}
      </div>
    </section>
  );
}
