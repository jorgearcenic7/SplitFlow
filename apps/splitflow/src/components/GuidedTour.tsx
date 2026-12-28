"use client";

import { X } from "lucide-react";
import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";
import { useStore } from "@/lib/store";
import { isTourDone, TOUR_GROUP, TOUR_LENGTH, TOUR_PATH, tourStep } from "@/lib/tour";
import { closeAssistant, openAssistant, useAssistantScene, useWindowOffered } from "./Assistant";
import { nightButton } from "./styles";

/** Takes a judge from the debt to the payment, one button at a time. Open while the address says so (TOUR_HREF). */
export function GuidedTour() {
  const searchParams = useSearchParams();
  const active = usePathname() === TOUR_PATH && searchParams.has("tour");
  return active ? <TourCard /> : null;
}

function TourCard() {
  const router = useRouter();
  const { groups, persona, plan } = useStore();
  const scene = useAssistantScene();
  const [expiredPlan, setExpiredPlan] = useState<string>();
  const planId = plan?.intentId;
  const windowOffered = useWindowOffered(planId);

  useEffect(() => {
    if (!plan) return;
    const timer = setTimeout(() => setExpiredPlan(plan.intentId), Date.parse(plan.expiresAt) - Date.now());
    return () => clearTimeout(timer);
  }, [plan]);

  const group = groups?.find((g) => g.id === TOUR_GROUP);
  const step =
    group &&
    tourStep({
      group,
      persona,
      plan,
      planExpired: planId !== undefined && planId === expiredPlan,
      windowOffered,
      scene,
    });

  const target = step?.target;
  useEffect(() => {
    if (!target) return;
    // On phones the agent covers the page, so show the side the button is on.
    if (target.startsWith("#agent-app")) openAssistant();
    else closeAssistant();
    const button = document.querySelector<HTMLElement>(target);
    if (!button) return;
    button.classList.add("tour-target");
    if (isCovered(button)) button.scrollIntoView({ block: "center" });
    return () => button.classList.remove("tour-target");
  }, [target]);

  if (!step) return null;
  const close = () => router.replace(TOUR_PATH, { scroll: false });
  const showTarget = () => {
    const button = document.querySelector<HTMLElement>(target!);
    button?.scrollIntoView({ block: "center" });
    button?.focus({ preventScroll: true });
  };

  return (
    <section
      id="guided-tour"
      aria-label="Guided tour"
      className="fixed inset-x-3 bottom-[calc(1rem+env(safe-area-inset-bottom))] z-60 rounded-2xl bg-night p-4 text-white shadow-xl sm:right-auto sm:w-md lg:bottom-6 lg:left-[calc(13.5rem+1.5rem)] lg:p-5"
    >
      <div className="flex items-center justify-between gap-3">
        <p className="text-sm text-night-muted">
          Guided tour, step {step.number} of {TOUR_LENGTH}
        </p>
        <button type="button" onClick={close} className="-my-2 -mr-2 inline-flex min-h-11 items-center gap-1.5 rounded-xl px-2 text-sm font-medium text-night-muted hover:text-white">
          {isTourDone(step) ? "Close" : "Skip tour"}
          <X aria-hidden="true" className="size-4" />
        </button>
      </div>
      <div role="status">
        <h2 className="mt-1 text-lg leading-snug font-bold">{step.title}</h2>
        <p className="mt-1 text-[15px] leading-snug text-night-muted">{step.text}</p>
      </div>
      {target && (
        <button type="button" onClick={showTarget} className={`${nightButton} mt-3 min-h-11`}>
          Show me where
        </button>
      )}
      {isTourDone(step) && (
        <Link href="/agent-activity" className={`${nightButton} mt-3 min-h-11`}>
          See what each agent did
        </Link>
      )}
    </section>
  );
}

/** Whether a button is off screen or behind the tour's own card. */
function isCovered(button: HTMLElement): boolean {
  const { top, bottom } = button.getBoundingClientRect();
  const cardTop = document.getElementById("guided-tour")?.getBoundingClientRect().top ?? innerHeight;
  return top < 0 || bottom > cardTop;
}
