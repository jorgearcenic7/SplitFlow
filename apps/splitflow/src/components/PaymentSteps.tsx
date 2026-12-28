"use client";

import { Check } from "lucide-react";
import { useStore } from "@/lib/store";
import { useAssistantScene, useWindowOffered } from "./Assistant";

const STEPS = ["Allow contact", "Review plan", "Confirm in bank"];

/** Whether the visitor's last message asks for a payment. The agent also asks to contact the bank for other things. */
function isAskingToPay(): boolean {
  const messages = document.querySelectorAll("#ns-msgs .ns-msg.user");
  return /\bpay(ment)?\b/i.test(messages[messages.length - 1]?.textContent ?? "");
}

/** Where the visitor's own part of a payment stands. Shows nothing while no payment is going on. */
export function PaymentSteps() {
  const { plan } = useStore();
  const scene = useAssistantScene();
  const windowOffered = useWindowOffered(plan?.intentId);
  if (!plan && (scene === "idle" || !isAskingToPay())) return null;
  const current = windowOffered ? 2 : plan || scene === "review" ? 1 : 0;

  return (
    <ol aria-label="Payment steps" className="flex gap-1.5 text-[13px]">
      {STEPS.map((step, index) => (
        <li key={step} aria-current={index === current ? "step" : undefined} className="flex flex-1 flex-col gap-1.5 text-night-muted aria-[current=step]:font-semibold aria-[current=step]:text-white">
          <span aria-hidden="true" className={`h-1 ${index > current ? "bg-night-line" : index === current ? "bg-gold" : "bg-gold/50"}`} />
          <span className="flex items-center gap-1">
            {index < current && <Check aria-label="Done:" className="size-3.5" />}
            {step}
          </span>
        </li>
      ))}
    </ol>
  );
}
