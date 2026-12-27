import { describe, expect, it } from "vitest";
import { reviewAction, type ReviewedAction } from "./action-review";
import { DEMO_GROUPS } from "./groups";

const plan = (bankBalanceCents: number, reserveCents: number): ReviewedAction => ({
  action: "plan_payment",
  arguments: { groupId: "rome", bankBalanceCents, reserveCents },
});
const values = (item: ReviewedAction) => reviewAction(item, DEMO_GROUPS, "mario")?.figures.map((f) => f.value);

describe("reviewAction", () => {
  it("says what is paid now, what is left and what stays in the bank", () => {
    expect(reviewAction(plan(8000, 3000), DEMO_GROUPS, "mario")?.figures).toEqual([
      { label: "Pay Jorge now", value: "€50.00" },
      { label: "Pay later", value: "€70.00" },
      { label: "You keep in the bank", value: "€30.00" },
    ]);
  });

  it("shows what really stays in the bank when it is more than the reserve", () => {
    expect(values(plan(50000, 3000))).toEqual(["€120.00", "€0.00", "€380.00"]);
  });

  it("gives the reason when nothing can be paid", () => {
    const review = reviewAction(plan(3000, 3000), DEMO_GROUPS, "mario");
    expect(review?.figures).toEqual([]);
    expect(review?.note).toContain("nothing can be paid now");
  });

  it("names the group of an import", () => {
    expect(values({ action: "import_expense", arguments: { groupId: "rome", transactionId: "tx_1234" } })).toEqual(["Trip to Rome", "tx_1234"]);
  });

  it("leaves an action it does not know to the runtime's own dialog", () => {
    expect(reviewAction({ action: "other" } as unknown as ReviewedAction, DEMO_GROUPS, "mario")).toBeNull();
  });
});
