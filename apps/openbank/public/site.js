// Boots the agent runtime in the page's assistant section (src/components/Assistant.tsx).
// The runtime asks the visitor before any irreversible action, such as a payment. Tessel Bank only
// shows that question as the payment it is.

import { confirmActions } from "./confirm-dialog.js";

const GREETING = "I can read the demo balance and card payments, and pay a plan made in SplitFlow. You confirm every payment before it is made.";
const SUGGESTIONS = ["What is my balance?", "List my card payments"];

function greet() {
  const first = document.querySelector("#ns-msgs .ns-msg.bot");
  if (!first) return;
  first.textContent = GREETING;
  const questions = document.createElement("div");
  questions.className = "suggestions";
  for (const question of SUGGESTIONS) {
    const button = Object.assign(document.createElement("button"), { type: "button", textContent: question });
    button.onclick = () => ask(question);
    questions.append(button);
  }
  first.append(questions);
}

/** Sends a message as if the visitor typed it. */
function ask(question) {
  document.querySelector("#ns-input").value = question;
  document.querySelector("#ns-send").click();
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
    const runtimeDialog = engine.onActionConfirm;
    engine.onActionConfirm = (items) => confirmActions(items, runtimeDialog);
    if (engine.mockLLM) {
      status.textContent = "Demo mode: scripted replies, not an AI model. Add your own key in AI model settings to use one.";
      greet();
    } else if (needsKey(engine)) {
      status.textContent = "The assistant needs your AI provider key. Add it in AI model settings.";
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
