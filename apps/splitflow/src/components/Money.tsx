import { formatCents } from "@splitflow/domain";

function balanceColor(cents: number): string {
  if (cents > 0) return "text-owed";
  if (cents < 0) return "text-owe";
  return "text-muted";
}

/** A headline amount. */
export function BigAmount({ cents }: { cents: number }) {
  return <span className="text-6xl leading-none font-bold tracking-[-0.045em] sm:text-7xl">{formatCents(cents)}</span>;
}

/** Signed balance: green when the member is owed money, rust when they owe. */
export function Balance({ cents }: { cents: number }) {
  return (
    <span className={`font-semibold ${balanceColor(cents)}`}>
      {(cents > 0 ? "+" : "") + formatCents(cents)}
    </span>
  );
}

/** "You are owed", "You owe" or "You are settled up", without the amount. */
export function balanceLabel(cents: number): string {
  if (cents > 0) return "You are owed";
  if (cents < 0) return "You owe";
  return "You are settled up";
}

export function BalanceSummary({ cents }: { cents: number }) {
  return (
    <span className="flex flex-col items-end gap-1">
      <span className="text-[13px] text-muted">{balanceLabel(cents)}</span>
      {cents !== 0 && (
        <span className={`text-lg leading-tight font-semibold ${balanceColor(cents)}`}>{formatCents(Math.abs(cents))}</span>
      )}
    </span>
  );
}
