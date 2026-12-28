"use client";

import { memo, useEffect, useState } from "react";

const SCRIPT_ID = "openbank-assistant";

/** The agent's panel: a column on desktop. Phones and tablets open it over the page, from a bar at the bottom. */
export function Assistant() {
  const [open, setOpen] = useState(false);

  return (
    <>
      <div className="fixed inset-x-0 bottom-0 z-40 bg-surface px-3 pt-2 pb-[max(0.625rem,env(safe-area-inset-bottom))] lg:hidden">
        <button type="button" onClick={() => setOpen(true)} className="flex min-h-15 w-full items-center gap-3 rounded-xs bg-pine py-2 pr-2.5 pl-3 text-left font-semibold text-white">
          <Mark size={30} />
          <span className="grow">Ask about your money</span>
          <span aria-hidden="true" className="size-10 shrink-0 bg-glaze bg-[url(/icons/send.svg)] bg-size-[20px] bg-center bg-no-repeat" />
        </button>
        <p className="mt-2 text-center text-[13px] text-muted">Simulated bank, synthetic people and money</p>
      </div>
      <section
        id="assistant"
        data-open={open || undefined}
        className="assistant z-50 flex flex-col gap-4 bg-pine px-4 pt-5 pb-4 text-white max-lg:fixed max-lg:inset-0 max-lg:not-data-open:hidden lg:sticky lg:top-0 lg:h-dvh lg:px-7 lg:pt-7"
        aria-labelledby="assistant-heading"
      >
        <div className="flex items-center gap-3">
          <Mark size={38} />
          <div className="grow">
            <h2 id="assistant-heading" className="display text-xl leading-tight">
              Tessel Bank agent
            </h2>
            <p className="text-sm text-pine-muted">You confirm every payment</p>
          </div>
          <button type="button" aria-label="Close the agent" onClick={() => setOpen(false)} className="-mr-2 size-11 text-3xl leading-none hover:bg-pine-raised lg:hidden">
            ×
          </button>
        </div>
        <AgentApp />
      </section>
    </>
  );
}

function Mark({ size }: { size: number }) {
  // eslint-disable-next-line @next/next/no-img-element -- a small SVG that needs no optimizing
  return <img src="/mark.svg" alt="" width={size} height={size} className="shrink-0" />;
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
      <div className="text-[13px] leading-snug text-pine-muted">
        <p id="assistant-status" role="status" className="inline">
          Connecting the assistant… If this message stays, the assistant could not load. You can still use the page
          directly.
        </p>{" "}
        <p className="inline">
          With your own key, your messages and this page&apos;s data go straight from your browser to your AI provider.
          Without one, SplitFlow&apos;s scripted demo answers and stores nothing.
        </p>
      </div>
    </>
  );
});
