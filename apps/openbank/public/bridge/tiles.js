// Money as tiles, the way Tessel Bank draws it on its pages and in its payment window.

/** What one tile is worth. */
export const TILE_CENTS = 1000;

/**
 * The tiles of an amount, as the part of each one that is filled: 2500 cents is [1, 1, 0.5].
 * @param {number} cents
 * @returns {number[]}
 */
export function tileParts(cents) {
  const whole = Array.from({ length: Math.floor(cents / TILE_CENTS) }, () => 1);
  const rest = (cents % TILE_CENTS) / TILE_CENTS;
  return rest > 0 ? [...whole, rest] : whole;
}
