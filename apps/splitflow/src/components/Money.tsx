import { formatCents } from "@splitflow/domain";

function balanceColor(cents: number): string {
  if (cents > 0) return "text-emerald-700";
  if (cents < 0) return "text-rose-700";
  return "text-slate-500";
}

/** Signed balance: green when the member is owed money, red when they owe. */
export function Balance({ cents }: { cents: number }) {
  return (
    <span className={`font-semibold tabular-nums ${balanceColor(cents)}`}>
      {(cents > 0 ? "+" : "") + formatCents(cents)}
    </span>
  );
}

export function BalanceSummary({ cents }: { cents: number }) {
  const text =
    cents > 0
      ? `You are owed ${formatCents(cents)}`
      : cents < 0
        ? `You owe ${formatCents(-cents)}`
        : "You are settled up";
  return <span className={`font-medium ${balanceColor(cents)}`}>{text}</span>;
}
