import { assertCents, type Cents } from "./money";

export type MemberId = string;

/** One member's part of an expense. The shares of an expense always add up to its amount. */
export interface Share {
  memberId: MemberId;
  cents: Cents;
}

/** 100% expressed in basis points, so percentages stay integers (12.5% = 1250). */
export const FULL_PERCENT_BP = 10_000;

/**
 * Splits an amount in proportion to integer weights. Leftover cents go one by one to the
 * largest fractional remainders, ties broken by input order, so the result is deterministic.
 */
function splitByWeights(amount: Cents, weights: readonly { memberId: MemberId; weight: number }[]): Share[] {
  assertCents(amount);
  const totalWeight = weights.reduce((sum, { weight }) => sum + weight, 0);
  if (weights.length === 0 || totalWeight <= 0) {
    throw new Error("An expense needs at least one member with a positive share");
  }

  const shares = weights.map(({ memberId, weight }, index) => ({
    memberId,
    cents: Math.floor((amount * weight) / totalWeight),
    remainder: (amount * weight) % totalWeight,
    index,
  }));

  let leftover = amount - shares.reduce((sum, share) => sum + share.cents, 0);
  const byRemainder = [...shares].sort((a, b) => b.remainder - a.remainder || a.index - b.index);
  for (const share of byRemainder) {
    if (leftover === 0) break;
    share.cents += 1;
    leftover -= 1;
  }

  return shares.map(({ memberId, cents }) => ({ memberId, cents }));
}

export function splitEqually(amount: Cents, memberIds: readonly MemberId[]): Share[] {
  return splitByWeights(
    amount,
    memberIds.map((memberId) => ({ memberId, weight: 1 })),
  );
}

/** Percentages in basis points; they must add up to exactly 100%. */
export function splitByPercentages(amount: Cents, percentages: readonly { memberId: MemberId; bp: number }[]): Share[] {
  percentages.forEach(({ bp }) => assertCents(bp));
  const total = percentages.reduce((sum, { bp }) => sum + bp, 0);
  if (total !== FULL_PERCENT_BP) {
    throw new Error(`Percentages must add up to 100%, got ${total / 100}%`);
  }
  return splitByWeights(
    amount,
    percentages.map(({ memberId, bp }) => ({ memberId, weight: bp })),
  );
}

/** Exact amounts per member; they must add up to the expense amount. */
export function splitByAmounts(amount: Cents, shares: readonly Share[]): Share[] {
  assertCents(amount);
  shares.forEach(({ cents }) => assertCents(cents));
  const total = shares.reduce((sum, { cents }) => sum + cents, 0);
  if (total !== amount) {
    throw new Error(`Shares add up to ${total} cents, expected ${amount}`);
  }
  return shares.map(({ memberId, cents }) => ({ memberId, cents }));
}

/** One receipt line and the members who share it. */
export interface Item {
  cents: Cents;
  memberIds: readonly MemberId[];
}

/**
 * Splits a receipt by item: each line equally among its members, then added up per member.
 * Returns a share for every member, in the given order, adding up to the sum of the lines.
 * Leftover cents of a line follow the members' order, so the result never depends on the order
 * the lines' members were picked in.
 */
export function splitByItems(memberIds: readonly MemberId[], items: readonly Item[]): Share[] {
  if (items.length === 0) {
    throw new Error("A receipt split needs at least one line");
  }
  const totals = new Map(memberIds.map((id) => [id, 0]));
  for (const item of items) {
    const unknown = item.memberIds.find((id) => !totals.has(id));
    if (unknown !== undefined) {
      throw new Error(`"${unknown}" is not a member of this group`);
    }
    const sharing = memberIds.filter((id) => item.memberIds.includes(id));
    if (sharing.length === 0) {
      throw new Error("Every receipt line needs at least one member");
    }
    for (const { memberId, cents } of splitEqually(item.cents, sharing)) {
      totals.set(memberId, (totals.get(memberId) ?? 0) + cents);
    }
  }
  return memberIds.map((memberId) => ({ memberId, cents: totals.get(memberId) ?? 0 }));
}
