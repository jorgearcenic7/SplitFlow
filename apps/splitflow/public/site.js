// Boots the agent runtime in the page's assistant section (src/components/Assistant.tsx).
// The runtime asks the visitor before it contacts OpenBank, and OpenBank's own window asks
// before any money moves, so SplitFlow adds no dialog of its own.

const GREETING = "I can show what you owe in your groups, import your OpenBank card payments as expenses, plan a payment that keeps a minimum balance in your bank, and send it to OpenBank for you to confirm there.";

function needsKey(engine) {
  return !engine.mockLLM && !engine.publisherFundedLLM && (!engine.byokKey || engine.byokKey === "demo");
}

/** Names the newest consent card and moves focus to its title, so a stray Enter answers nothing. */
function focusConsentCard() {
  const cards = document.querySelectorAll("#ns-msgs .ns-consent");
  const card = cards[cards.length - 1];
  const title = card?.querySelector(".ns-consent-title");
  if (!title) return;
  card.setAttribute("role", "group");
  card.setAttribute("aria-label", title.textContent);
  const active = document.activeElement;
  if (active && active !== document.body && !active.closest("#agent-app")) return;
  title.tabIndex = -1;
  title.focus();
}

async function start() {
  const status = document.querySelector("#assistant-status");
  const siteBase = new URL("./", import.meta.url).href;
  try {
    const { boot } = await import("./runtime/index.js");
    const { engine } = await boot("#agent-app", {
      originUrl: siteBase,
      sandboxWorkerUrl: new URL("runtime/sandbox-worker.js", siteBase).href,
    });
    const defaultConsent = engine.onConsent;
    engine.onConsent = async (info) => {
      const answer = defaultConsent(info);
      focusConsentCard();
      return answer;
    };
    if (needsKey(engine)) {
      status.textContent = "The assistant needs your AI provider key. Add it in AI model settings below; it goes straight from your browser to your provider.";
    } else {
      status.textContent = "Assistant connected to this page.";
      const first = document.querySelector("#ns-msgs .ns-msg.bot");
      if (first) first.textContent = GREETING;
    }
  } catch (error) {
    // The page keeps working without the assistant.
    status.textContent = "The assistant could not load. You can still use the page directly.";
    console.error("Assistant startup failed", error);
  }
}

await start();
