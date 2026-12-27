import { describe, expect, it } from "vitest";
import { DEMO_GROUPS } from "./groups";
import { planPayment, type PaymentPlan } from "./settlement";
import { isTourDone, tourStep, type TourState } from "./tour";

const rome = DEMO_GROUPS[0]!;
const quote = planPayment(DEMO_GROUPS, "mario", { groupId: "rome", bankBalanceCents: 8000, reserveCents: 3000 });
if (!quote.ok) throw new Error(quote.reason);
const plan: PaymentPlan = { ...quote, intentId: "pi_1", expiresAt: "2026-12-27T15:05:00.000Z", bankRequest: "Pay SplitFlow payment intent pi_1." };

const start: TourState = { group: rome, persona: "mario", plan: null, planExpired: false, windowOffered: false, scene: "idle" };
const step = (changes: Partial<TourState> = {}) => tourStep({ ...start, ...changes });

describe("tourStep", () => {
  it("follows the payment from the debt to the verified payment", () => {
    expect(step()).toMatchObject({ number: 1, title: "Mario owes Jorge €120.00", target: '[data-tour="pay"]' });
    expect(step({ scene: "busy" })?.number).toBe(2);
    expect(step({ scene: "consent" })?.number).toBe(2);
    expect(step({ scene: "review" })?.number).toBe(3);
    expect(step({ plan })).toMatchObject({ number: 4, title: "Send the €50.00 to the bank", target: '[data-tour="send"]' });
    expect(step({ plan, scene: "consent" })?.number).toBe(4);
    expect(step({ plan, scene: "window" })?.number).toBe(5);
    expect(step({ plan, windowOffered: true, scene: "busy" })?.number).toBe(5);
    expect(step({ plan, windowOffered: true })).toMatchObject({ number: 6, target: '[data-tour="verify"]' });

    const paid = step({ group: { ...rome, payments: [{ fromId: "mario", toId: "jorge", cents: 5000 }] } })!;
    expect(paid.title).toBe("€50.00 paid, €70.00 left");
    expect(isTourDone(paid)).toBe(true);
  });

  it("goes back to the start when the plan expires unsent", () => {
    expect(step({ plan, planExpired: true })).toMatchObject({ number: 1, title: "That plan expired", target: '[data-tour="pay"]' });
  });

  it("still asks to verify an expired plan that may have been paid", () => {
    expect(step({ plan, planExpired: true, windowOffered: true })?.number).toBe(6);
  });

  it("asks for Mario when the visitor sees the page as someone else", () => {
    expect(step({ persona: "jorge" })?.target).toBe('[data-tour="persona"]');
  });

  it("has nothing to follow without a debt", () => {
    expect(step({ group: { ...rome, expenses: [] } })).toBeNull();
  });
});
