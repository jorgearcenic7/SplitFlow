"use client";

import { memo, useEffect } from "react";

const SCRIPT_ID = "openreceipts-assistant";

/**
 * The OpenReceipts assistant. public/site.js boots the agentic-web runtime into #agent-app,
 * which React never renders again, so the runtime owns that DOM.
 */
export const Assistant = memo(function Assistant() {
  useEffect(() => {
    if (document.getElementById(SCRIPT_ID)) return;
    const script = Object.assign(document.createElement("script"), { id: SCRIPT_ID, type: "module", src: "/site.js" });
    document.head.append(script);
  }, []);

  return (
    <section id="assistant" className="assistant rounded-xl bg-white p-6 shadow-sm" aria-labelledby="assistant-heading">
      <h2 id="assistant-heading" className="text-lg font-semibold">
        Ask OpenReceipts
      </h2>
      <p className="text-slate-600">
        Read a receipt line by line and match it with a bank payment. You confirm every match before it is saved.
      </p>
      <p className="assistant-note mt-1 text-sm text-slate-500">
        With your own key, your messages and this page&apos;s data go straight from your browser to the AI provider you
        choose below. Without one, SplitFlow&apos;s scripted demo answers and stores nothing. All receipts here are synthetic demo data.
      </p>
      <p id="assistant-status" role="status" className="mt-2 text-sm text-slate-500">
        Connecting the assistant… If this message stays, the assistant could not load. You can still use the page
        directly.
      </p>
      <div id="agent-app">
        <div data-ns-slot="header"></div>
        <div className="assistant-panels">
          <div data-ns-slot="chat"></div>
          <div data-ns-slot="agents"></div>
        </div>
        <div data-ns-slot="settings"></div>
      </div>
    </section>
  );
});
