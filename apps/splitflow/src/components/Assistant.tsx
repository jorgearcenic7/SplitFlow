"use client";

import { ArrowRight, X } from "lucide-react";
import { memo, useEffect, useState, useSyncExternalStore } from "react";
import { useStore } from "@/lib/store";
import type { AssistantScene } from "@/lib/tour";
import { Mark } from "./Logo";
import { PaymentSteps } from "./PaymentSteps";

const SCRIPT_ID = "splitflow-assistant";

const SUBTITLES: Record<AssistantScene, string> = {
  idle: "Asks before it contacts your bank",
  busy: "Working…",
  consent: "Waiting for your answer",
  review: "Waiting for your answer",
  window: "Waiting for you to open Tessel Bank",
};

/** The agent's panel: a column on desktop, and a sheet over the page on phones and tablets. */
export function Assistant() {
  const open = useAssistantOpen();
  const scene = useAssistantScene();
  const { plan } = useStore();
  return (
    <section
      id="assistant"
      data-open={open || undefined}
      className="assistant z-50 flex flex-col gap-4 bg-night px-4 pt-5 pb-4 text-white max-lg:fixed max-lg:inset-0 max-lg:not-data-open:hidden lg:sticky lg:top-0 lg:z-auto lg:h-dvh lg:px-7 lg:pt-7 lg:in-has-data-landing:col-start-2 lg:in-has-data-landing:row-span-2 lg:in-has-data-landing:row-start-1"
      aria-labelledby="assistant-heading"
    >
      <div className="flex items-center gap-3">
        <Mark className="size-9.5 shrink-0 text-night-mark" />
        <div className="grow">
          <h2 id="assistant-heading" className="text-[22px] leading-tight font-semibold">
            SplitFlow agent
          </h2>
          <p className="text-sm text-night-muted">{SUBTITLES[scene]}</p>
        </div>
        <button type="button" aria-label="Close the agent" onClick={closeAssistant} className="-mr-2 inline-flex size-11 items-center justify-center rounded-xl hover:bg-night-raised lg:hidden">
          <X aria-hidden="true" className="size-5.5" />
        </button>
      </div>
      <PaymentSteps />
      {plan && scene === "idle" && (
        <button type="button" onClick={closeAssistant} className="flex min-h-11 items-center justify-between rounded-xl border border-night-line px-3.5 text-[15px] font-semibold hover:bg-night-raised lg:hidden">
          See the payment plan
          <ArrowRight aria-hidden="true" className="size-4.5" />
        </button>
      )}
      <BlockedCookiesNotice />
      <AgentApp />
    </section>
  );
}

/** Shown once Tessel Bank answers from a frame that cannot share cookies with its own window. */
function BlockedCookiesNotice() {
  const [blocked, setBlocked] = useState(false);
  useEffect(() => {
    const show = () => setBlocked(true);
    addEventListener("splitflow:separate-demo", show);
    return () => removeEventListener("splitflow:separate-demo", show);
  }, []);
  if (!blocked) return null;
  return (
    <p role="alert" className="rounded-xl border border-night-line bg-night-raised px-3.5 py-3 text-sm">
      Your browser blocks third-party cookies, so the agents see a separate copy of the demo bank, without your payments or
      the trap. Allow them for this site and reload to see everything.
    </p>
  );
}

/**
 * The runtime's chat. public/site.js boots the agentic-web runtime into #agent-app,
 * which React never renders again, so the runtime owns that DOM.
 */
const AgentApp = memo(function AgentApp() {
  useEffect(() => {
    if (document.getElementById(SCRIPT_ID)) return;
    const script = Object.assign(document.createElement("script"), { id: SCRIPT_ID, type: "module", src: "/site.js" });
    document.head.append(script);
  }, []);

  return (
    <>
      <div id="agent-app">
        <div data-ns-slot="header"></div>
        <div data-ns-slot="chat"></div>
        <div data-ns-slot="agents"></div>
        <div data-ns-slot="settings"></div>
      </div>
      <div className="text-[13px] leading-snug text-night-muted">
        <p id="assistant-status" role="status" className="inline">
          Connecting the assistant… If this message stays, the assistant could not load. You can still use the page
          directly.
        </p>{" "}
        <p className="inline">
          With your own key, your messages and this page&apos;s data go straight from your browser to your AI provider.
        </p>
      </div>
    </>
  );
});

/** Whether the sheet covers the page. Desktop always shows the panel, whatever this says. */
let open = false;
const openListeners = new Set<() => void>();

function setOpen(value: boolean) {
  open = value;
  for (const notify of openListeners) notify();
}

export const openAssistant = () => setOpen(true);
export const closeAssistant = () => setOpen(false);

function onOpenChange(notify: () => void) {
  openListeners.add(notify);
  return () => void openListeners.delete(notify);
}

const useAssistantOpen = () => useSyncExternalStore(onOpenChange, () => open, () => false);

/** The runtime marks its input bar while a turn runs, consent cards and confirmations included. */
const isAssistantBusy = () => document.querySelector('#agent-app [data-turn-active="true"]') !== null;

function onBusyChange(notify: () => void) {
  const observer = new MutationObserver(notify);
  observer.observe(document.body, { subtree: true, attributeFilter: ["data-turn-active"] });
  return () => observer.disconnect();
}

export const useAssistantBusy = () => useSyncExternalStore(onBusyChange, isAssistantBusy, () => false);

/** Which of the runtime's cards or dialogs waits for the visitor, if any. */
function assistantScene(): AssistantScene {
  if (document.querySelector("dialog.action-review")) return "review";
  if (document.querySelector("#agent-app .ns-action-window .ns-consent-actions")) return "window";
  if (document.querySelector("#agent-app .ns-consent-actions")) return "consent";
  return isAssistantBusy() ? "busy" : "idle";
}

function onSceneChange(notify: () => void) {
  const observer = new MutationObserver(notify);
  observer.observe(document.body, { subtree: true, childList: true, attributeFilter: ["data-turn-active"] });
  return () => observer.disconnect();
}

export const useAssistantScene = () => useSyncExternalStore(onSceneChange, assistantScene, () => "idle" as const);

/** Whether the visitor was already offered Tessel Bank's window for this plan. */
export function useWindowOffered(planId: string | undefined): boolean {
  const scene = useAssistantScene();
  const [offeredFor, setOfferedFor] = useState<string>();
  if (scene === "window" && planId !== offeredFor) setOfferedFor(planId);
  return planId !== undefined && planId === offeredFor;
}

/** Set by public/site.js once the assistant can take messages. */
const isAssistantReady = () => document.querySelector("#agent-app[data-ready]") !== null;
const READY_EVENT = "splitflow:assistant-ready";

let waiting: string | undefined;

/** Keeps the last request made while the assistant loads, and sends it as soon as it can take it. */
function askWhenReady(text: string) {
  if (waiting === undefined) {
    addEventListener(
      READY_EVENT,
      () => {
        const request = waiting;
        waiting = undefined;
        if (request !== undefined) askAssistant(request);
      },
      { once: true },
    );
  }
  waiting = text;
  const status = document.getElementById("assistant-status");
  if (status) status.textContent = "Starting the assistant. Your request will be sent as soon as it is ready.";
}

/**
 * Sends a message to the assistant as if the visitor typed it. While a turn runs it only shows the chat: the runtime
 * would add the message to that turn, which has already used its one call to Tessel Bank.
 */
export function askAssistant(text: string) {
  openAssistant();
  if (!isAssistantReady()) return askWhenReady(text);
  if (isAssistantBusy()) return;
  const input = document.querySelector<HTMLInputElement>("#ns-input");
  const send = document.querySelector<HTMLButtonElement>("#ns-send");
  if (!input || !send) return;
  input.value = text;
  input.dispatchEvent(new Event("input", { bubbles: true }));
  send.click();
}
