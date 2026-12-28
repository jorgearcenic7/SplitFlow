import { formatCents } from "@splitflow/domain";
import type { AccountStatement } from "@/lib/bank";
import type { StatementLine } from "@/lib/statement";
import { TILE_CENTS } from "../../public/bridge/tiles.js";
import { Tiles } from "./Tiles";

/** Phones show the date and the type under the description instead of in their own columns. */
const WIDE = "max-sm:hidden";

/** An account's balance and its transactions. */
export function Statement({ account, lines }: { account: AccountStatement; lines: StatementLine[] }) {
  return (
    <>
      <p className="text-muted">Balance</p>
      <p className="display text-[52px] leading-tight tabular-nums sm:text-6xl">{formatCents(account.balanceCents)}</p>
      <div className="mt-3 text-glaze [--tile:26px] sm:[--tile:30px]">
        <Tiles cents={account.balanceCents} />
      </div>
      <p className="mt-3 text-sm text-muted">Each tile is {formatCents(TILE_CENTS)}. Only you see this balance.</p>

      <h2 className="mt-10 mb-3 text-[19px] font-semibold">Transactions</h2>
      {lines.length === 0 ? (
        <p className="text-muted">Nothing yet. Payments confirmed at Tessel Bank show up here.</p>
      ) : (
        <table className="w-full">
          <thead className="border-b border-control text-left text-sm text-muted *:*:pb-2 *:*:font-medium">
            <tr>
              <th scope="col">Description</th>
              <th scope="col" className={WIDE}>Date</th>
              <th scope="col" className={WIDE}>Type</th>
              <th scope="col" className="text-right">Amount</th>
            </tr>
          </thead>
          <tbody className="align-baseline *:border-b *:border-line *:*:py-3.5">
            {lines.map((line) => {
              const day = line.date.toLocaleDateString("en-IE", { day: "numeric", month: "short" });
              return (
                <tr key={line.id}>
                  <td className="pr-4 wrap-anywhere">
                    <span className="font-semibold">{line.title}</span>
                    <span className="block text-sm text-muted sm:hidden">
                      {day}, {line.type.toLowerCase()}
                    </span>
                    {line.reference && <span className="block text-sm text-muted">{line.reference}</span>}
                  </td>
                  <td className={`${WIDE} pr-4 whitespace-nowrap text-muted`}>{day}</td>
                  <td className={`${WIDE} pr-4 whitespace-nowrap text-muted`}>{line.type}</td>
                  <td className={`text-right font-semibold whitespace-nowrap tabular-nums ${line.amountCents > 0 ? "text-glaze" : ""}`}>
                    {line.amountCents > 0 && "+"}
                    {formatCents(line.amountCents)}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      )}
    </>
  );
}
