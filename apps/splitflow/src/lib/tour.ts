import { formatCents } from "@splitflow/domain";
import { DEMO_RESERVE_CENTS, type Group } from "./groups";
import { debtsOf, type PaymentPlan } from "./settlement";

/** The tour's address. A link to it, from anywhere, starts the tour. */
export const TOUR_PATH = "/groups/rome";
export const TOUR_HREF = `${TOUR_PATH}?tour=1`;
export const TOUR_GROUP = "rome";
export const TOUR_PERSONA = "mario";
export const TOUR_LENGTH = 6;

/** What the assistant is doing, as the visitor sees it: waiting for one of their answers, working or idle. */
export type AssistantScene = "consent" | "review" | "window" | "busy" | "idle";

export interface TourStep {
  number: number;
  title: string;
  text: string;
  /** Selector of the button to press next. Without one there is nothing to press on this page. */
  target?: string;
}

export interface TourState {
  group: Group;
  persona: string;
  plan: PaymentPlan | null;
  planExpired: boolean;
  /** Whether the visitor was already offered Tessel Bank's window for this plan. */
  windowOffered: boolean;
  scene: AssistantScene;
}

const PAY = '[data-tour="pay"]';
const SEND = '[data-tour="send"]';
const VERIFY = '[data-tour="verify"]';
const ALLOW = '#agent-app .ns-consent-actions [data-d="allow"]';
const OPEN_BANK = '#agent-app .ns-action-window [data-d="open"]';

const WORKING = { title: "The agents are working", text: "The next step appears here when they need you." };

/**
 * The step to show, worked out from what already happened instead of counting clicks, so the visitor can decline,
 * go back or explore without losing the tour. null when there is no debt left to follow.
 */
export function tourStep({ group, persona, plan, planExpired, windowOffered, scene }: TourState): TourStep | null {
  if (persona !== TOUR_PERSONA) {
    return { number: 1, title: "This tour follows Mario", text: "He is the one who has to pay. Choose Mario (pays) at the top of the page.", target: '[data-tour="persona"]' };
  }

  if (scene === "window") {
    return { number: 5, title: "Pay in the bank's own window", text: "The chat cannot move money. Press Open Tessel Bank, check the payment and confirm it there.", target: OPEN_BANK };
  }
  if (scene === "review") {
    return { number: 3, title: "Check the figures", text: "Code worked them out, not the AI. Press Save plan. No money moves yet." };
  }
  if (scene === "consent") {
    return plan
      ? { number: 4, title: "Allow the payment request", text: "Only the plan's id is sent. Tessel Bank reads the amount from SplitFlow's server, not from the chat.", target: ALLOW }
      : { number: 2, title: "Let the two agents talk", text: "SplitFlow's agent wants to ask Tessel Bank's agent how much Mario can pay. The bank answers with that amount, never with the balance. Press Allow.", target: ALLOW };
  }
  if (scene === "busy") {
    if (!plan) return { number: 2, ...WORKING };
    return windowOffered
      ? { number: 5, title: "Pay in the bank's own window", text: "Tessel Bank's window is open. Confirm the payment there, then come back here." }
      : { number: 4, ...WORKING };
  }

  if (plan && windowOffered) {
    const retry = planExpired ? "press Pay with Tessel Bank to plan again" : "press Send to Tessel Bank again";
    return { number: 6, title: "Check it with the bank", text: `SplitFlow does not trust the chat. Press Verify payment and its server asks the bank's. If you did not pay, ${retry}.`, target: VERIFY };
  }
  if (plan && !planExpired) {
    return { number: 4, title: `Send the ${formatCents(plan.paymentCents)} to the bank`, text: `The plan is saved and ${formatCents(plan.remainingCents)} stays for later. Press Send to Tessel Bank.`, target: SEND };
  }

  const debt = debtsOf([group], TOUR_PERSONA)[0];
  const paidCents = group.payments.filter((p) => p.fromId === TOUR_PERSONA).reduce((sum, p) => sum + p.cents, 0);
  if (paidCents > 0) {
    return { number: TOUR_LENGTH, title: `${formatCents(paidCents)} paid, ${formatCents(debt?.debtCents ?? 0)} left`, text: "Two sites, two agents and one payment that you approved. Press Reset demo at the top to see it again, or to try to trick the agent." };
  }
  if (!debt) return null;
  if (planExpired) {
    return { number: 1, title: "That plan expired", text: "Plans last five minutes, and nothing was paid. Press Pay with Tessel Bank to make a new one.", target: PAY };
  }
  return {
    number: 1,
    title: `Mario owes ${debt.payToName} ${debt.debt}`,
    text: `He wants to pay what he can and keep ${formatCents(DEMO_RESERVE_CENTS)} in the bank. Press Pay with Tessel Bank.`,
    target: PAY,
  };
}

/** Whether this step is the end of the tour. */
export const isTourDone = (step: TourStep) => step.number === TOUR_LENGTH && !step.target;
