import { expect, it } from "vitest";
import { answerPayable } from "./payable";

it("answers the demo case: 50 of 120, keeping 30", () => {
  expect(answerPayable(8000, 12000, 3000)).toBe(5000);
});

it("never answers more than the amount, less than zero or into the reserve", () => {
  expect(answerPayable(50000, 12000, 3000)).toBe(12000);
  expect(answerPayable(2000, 12000, 3000)).toBe(0);
  expect(answerPayable(8765, 12000, 3050)).toBeLessThanOrEqual(8765 - 3050);
});

it("gives every balance in the same €10 the same answer, whatever is asked", () => {
  for (const reserve of [0, 1, 2999, 3050, 8001]) {
    expect(answerPayable(8765, 12000, reserve)).toBe(answerPayable(8000, 12000, reserve));
  }
});
