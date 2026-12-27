import { payableNow, type Cents } from "@splitflow/domain";

const STEP_CENTS = 1000;

/**
 * What Tessel Bank tells a partner that asks how much of an amount can be paid while keeping a reserve.
 * The partner knows the reserve, so an exact answer would give the balance away (50 + 30 = 80). Counting
 * the balance in whole steps of €10, rounded down, hides the exact figure however often it asks.
 */
export function answerPayable(balance: Cents, amount: Cents, reserve: Cents): Cents {
  return payableNow(amount, balance - (balance % STEP_CENTS), reserve);
}
