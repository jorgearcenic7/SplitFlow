"use client";

import { memo, useEffect } from "react";

const SCRIPT_ID = "openbank-assistant";

/**
 * The Tessel Bank assistant. public/site.js boots the agentic-web runtime into #agent-app,
 * which React never renders again, so the runtime owns that DOM.
 */
export const Assistant = memo(function Assistant() {
  useEffect(() => {
    if (document.getElementById(SCRIPT_ID)) return;
    const script = Object.assign(document.createElement("script"), { id: SCRIPT_ID, type: "module", src: "/site.js" });
    document.head.append(script);
  }, []);

  return (
    <section id="assistant" className="mt-1 grid gap-1 md:grid-cols-[18rem_minmax(0,1fr)]" aria-labelledby="assistant-heading">
      <div className="flex flex-col gap-3 bg-surface p-5 sm:p-7">
        <h2 id="assistant-heading" className="display text-2xl">
          Ask Tessel Bank
        </h2>
        <p>Check the demo balance and pay the demo payee. You confirm every payment before it is made.</p>
        <p id="assistant-status" role="status" className="text-sm text-muted">
          Connecting the assistant… If this message stays, the assistant could not load. You can still use the page
          directly.
        </p>
        <p className="assistant-note text-sm text-muted">
          With your own key, your messages and this page&apos;s data go straight from your browser to the AI provider you
          choose. Without one, SplitFlow&apos;s scripted demo answers and stores nothing.
        </p>
      </div>
      <div id="agent-app" className="min-w-0 bg-surface p-5 sm:p-7">
        <div data-ns-slot="header"></div>
        <div data-ns-slot="chat"></div>
        <div data-ns-slot="agents"></div>
        <div data-ns-slot="settings"></div>
      </div>
    </section>
  );
});
