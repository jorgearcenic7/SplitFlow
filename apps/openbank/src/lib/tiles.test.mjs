import { expect, it } from "vitest";
import { tileParts } from "../../public/bridge/tiles.js";

it.each([
  [0, []],
  [3000, [1, 1, 1]],
  [2550, [1, 1, 0.55]],
  [400, [0.4]],
])("draws %i cents as tiles of €10", (cents, parts) => {
  expect(tileParts(cents)).toEqual(parts);
});
