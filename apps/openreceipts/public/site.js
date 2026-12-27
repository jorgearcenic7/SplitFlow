// Boots the agent runtime in the page's assistant section (src/components/Assistant.tsx).
// The runtime asks the visitor before any irreversible action, such as saving a match, so
// OpenReceipts adds no dialog of its own.

const GREETING = "I can read your synthetic demo receipts line by line and save a suggested match with a bank payment. You confirm every match before it is saved.";

function greet() {
  const first = document.querySelector("#ns-msgs .ns-msg.bot");
  if (first) first.textContent = GREETING;
}

function needsKey(engine) {
  return !engine.mockLLM && !engine.publisherFundedLLM && (!engine.byokKey || engine.byokKey === "demo");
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
    if (engine.mockLLM) {
      status.textContent = "Demo mode: replies are scripted, not written by an AI model, but the tools, consent cards and confirmations work as usual. To use a real model, add your own key in AI model settings below; it goes straight from your browser to your provider.";
      greet();
    } else if (needsKey(engine)) {
      status.textContent = "The assistant needs your AI provider key. Add it in AI model settings below; it goes straight from your browser to your provider.";
    } else {
      status.textContent = "Assistant connected to this page.";
      greet();
    }
  } catch (error) {
    // The page keeps working without the assistant.
    status.textContent = "The assistant could not load. You can still use the page directly.";
    console.error("Assistant startup failed", error);
  }
}

await start();
