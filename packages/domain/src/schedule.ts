import { assertCents, type Cents } from "./money";
import { splitEqually } from "./split";

export interface Instalment {
  /** Calendar date, YYYY-MM-DD. */
  dueDate: string;
  cents: Cents;
}

export const MAX_INSTALMENTS = 12;
export const MAX_INTERVAL_DAYS = 90;

const DATE = /^\d{4}-\d{2}-\d{2}$/;
const DAY_MS = 24 * 60 * 60 * 1000;

/**
 * Splits an amount into equal instalments, one every `intervalDays` from `firstDate`. Leftover cents
 * go to the first instalments, so the instalments always add up to the amount. Pure: the caller
 * picks the first date.
 */
export function proposeInstalments(amount: Cents, count: number, firstDate: string, intervalDays: number): Instalment[] {
  assertCents(amount);
  if (amount === 0) throw new Error("There is nothing left to schedule");
  if (!Number.isInteger(count) || count < 1 || count > MAX_INSTALMENTS) {
    throw new Error(`Choose between 1 and ${MAX_INSTALMENTS} instalments`);
  }
  if (!Number.isInteger(intervalDays) || intervalDays < 1 || intervalDays > MAX_INTERVAL_DAYS) {
    throw new Error(`Choose between 1 and ${MAX_INTERVAL_DAYS} days between instalments`);
  }
  const start = Date.parse(`${firstDate}T00:00:00Z`);
  if (!DATE.test(firstDate) || Number.isNaN(start) || new Date(start).toISOString().slice(0, 10) !== firstDate) throw new Error(`Invalid date: "${firstDate}"`);
  if (count > amount) throw new Error("Each instalment needs at least one cent");

  const parts = splitEqually(amount, Array.from({ length: count }, (_, i) => String(i)));
  return parts.map(({ cents }, i) => ({
    dueDate: new Date(start + i * intervalDays * DAY_MS).toISOString().slice(0, 10),
    cents,
  }));
}
