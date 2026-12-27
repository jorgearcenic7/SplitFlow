"use client";

import { memo, useEffect } from "react";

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
      className="assistant flex min-h-[calc(100dvh-5.5rem)] scroll-mt-4 flex-col gap-3 rounded-3xl bg-surface p-4 lg:sticky lg:top-4 lg:h-[calc(100dvh-2rem)] lg:min-h-0 lg:overflow-y-auto"
      aria-labelledby="assistant-heading"
    >
      <h2 id="assistant-heading" className="sr-only">
        Ask SplitFlow
      </h2>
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
        choose. OpenBank asks you before any money moves.
      </p>
    </section>
  );
});

/** Sends a message to the assistant as if the visitor typed it. */
export function askAssistant(text: string) {
  document.getElementById("assistant")?.scrollIntoView({ behavior: "smooth" });
  const input = document.querySelector<HTMLInputElement>("#ns-input");
  const send = document.querySelector<HTMLButtonElement>("#ns-send");
  if (!input || !send) return;
  input.value = text;
  input.dispatchEvent(new Event("input", { bubbles: true }));
  send.click();
}
