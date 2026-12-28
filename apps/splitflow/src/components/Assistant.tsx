"use client";

import { Landmark } from "lucide-react";
import { memo, useEffect, useSyncExternalStore } from "react";
import type { AssistantScene } from "@/lib/tour";
import { Mark } from "./Logo";

const SCRIPT_ID = "splitflow-assistant";

/**
 * The SplitFlow assistant. public/site.js boots the agentic-web runtime into #agent-app,
 * which React never renders again, so the runtime owns that DOM.
 */
export const Assistant = memo(function Assistant() {
  useEffect(() => {
    if (document.getElementById(SCRIPT_ID)) return;
    const script = Object.assign(document.createElement("script"), { id: SCRIPT_ID, type: "module", src: "/site.js" });
    document.head.append(script);
  }, []);

  return (
    <section
      id="assistant"
      className="assistant flex min-h-[calc(100dvh-5.5rem)] scroll-mt-4 flex-col gap-4 rounded-2xl border border-line bg-surface p-4 sm:p-6 lg:sticky lg:top-6 lg:h-[calc(100dvh-7.75rem)] lg:min-h-0 lg:overflow-y-auto"
      aria-labelledby="assistant-heading"
    >
      <h2 id="assistant-heading" className="text-xl font-bold">
        Agent conversation
      </h2>
      <p className="flex items-center gap-3 border-b border-line pb-4 font-bold">
        <Mark className="size-7 text-brand" />
        SplitFlow
        <span className="h-0.5 grow bg-brand">
          <span className="sr-only">talks to</span>
        </span>
        Tessel Bank
        <Landmark aria-hidden="true" className="size-6 text-owed" />
      </p>
      <div id="agent-app" className="flex shrink-0 grow flex-col gap-3">
        <div data-ns-slot="header"></div>
        <div data-ns-slot="chat"></div>
        <div data-ns-slot="agents"></div>
        <div data-ns-slot="settings"></div>
      </div>
      <p id="assistant-status" role="status" className="text-xs leading-relaxed text-muted">
        Connecting the assistant… If this message stays, the assistant could not load. You can still use the page
        directly.
      </p>
      <p className="assistant-note text-xs leading-relaxed text-muted">
        With your own key, your messages and this page&apos;s data go straight from your browser to the AI provider you
        choose. Tessel Bank asks you before any money moves.
      </p>
    </section>
  );
});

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
  document.getElementById("assistant")?.scrollIntoView({ behavior: "smooth" });
  if (!isAssistantReady()) return askWhenReady(text);
  if (isAssistantBusy()) return;
  const input = document.querySelector<HTMLInputElement>("#ns-input");
  const send = document.querySelector<HTMLButtonElement>("#ns-send");
  if (!input || !send) return;
  input.value = text;
  input.dispatchEvent(new Event("input", { bubbles: true }));
  send.click();
}
