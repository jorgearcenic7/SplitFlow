import { describe, expect, it } from "vitest";
import { reviewAction, type ReviewedAction } from "./action-review";
import { DEMO_GROUPS } from "./groups";

const plan: ReviewedAction = { action: "plan_payment", arguments: { groupId: "rome" } };
const values = (item: ReviewedAction) => reviewAction(item, DEMO_GROUPS, "mario", null)?.figures.map((f) => f.value);

describe("reviewAction", () => {
  it("says what is paid now, what is left and what stays in the bank", () => {
    expect(reviewAction(plan, DEMO_GROUPS, "mario", { payableCents: 5000, reserveCents: 3000 })?.figures).toEqual([
      { label: "Pay Jorge now", value: "€50.00" },
      { label: "Pay later", value: "€70.00" },
      { label: "You keep at least", value: "€30.00" },
    ]);
  });

  it("gives the reason when nothing can be paid", () => {
    const review = reviewAction(plan, DEMO_GROUPS, "mario", { payableCents: 0, reserveCents: 3000 });
    expect(review?.figures).toEqual([{ label: "Group", value: "Trip to Rome" }]);
    expect(review?.note).toContain("nothing can be paid now");
  });

  it("names the group and saves nothing when the bank gave no answer for this plan", () => {
    expect(reviewAction(plan, DEMO_GROUPS, "mario", null)).toMatchObject({
      title: "Check this payment plan?",
      figures: [{ label: "Group", value: "Trip to Rome" }],
    });
  });

  it("names the group of an import", () => {
    expect(values({ action: "import_expense", arguments: { groupId: "rome", transactionId: "tx_1234" } })).toEqual(["Trip to Rome", "tx_1234"]);
  });

  it("leaves an action it does not know to the runtime's own dialog", () => {
    expect(reviewAction({ action: "other" } as unknown as ReviewedAction, DEMO_GROUPS, "mario", null)).toBeNull();
  });
});
