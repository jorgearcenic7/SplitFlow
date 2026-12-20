/** Amounts are always integer cents. Floats never hold money. */
export type Cents = number;

const AMOUNT_PATTERN = /^(\d+)(?:[.,](\d{1,2}))?$/;

/** Parses a non-negative decimal string such as "12", "12.5" or "12,50" into cents. */
export function parseCents(input: string): Cents {
  const match = AMOUNT_PATTERN.exec(input.trim());
  if (!match) {
    throw new Error(`Invalid amount: "${input}"`);
  }
  const [, units = "0", fraction = ""] = match;
  const cents = Number(units) * 100 + Number(fraction.padEnd(2, "0"));
  assertCents(cents);
  return cents;
}

export function formatCents(cents: Cents, currency = "EUR", locale = "en-IE"): string {
  assertCents(cents, { allowNegative: true });
  return new Intl.NumberFormat(locale, { style: "currency", currency }).format(cents / 100);
}

export function assertCents(value: number, { allowNegative = false } = {}): asserts value is Cents {
  if (!Number.isSafeInteger(value) || (!allowNegative && value < 0)) {
    throw new Error(`Invalid cents value: ${value}`);
  }
}
