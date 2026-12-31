// Boots the agent runtime in the page's assistant section (src/components/Assistant.tsx).
// The runtime asks the visitor before it contacts Tessel Bank, and Tessel Bank's own window asks
// before any money moves. SplitFlow only rewords the runtime's confirmation of its own actions.

import { confirmActions } from "./confirm-dialog.js";
import { guardPayments } from "./payment-guard.js";

const GREETING = "I can show what you owe, import your Tessel Bank card payments as expenses, and plan a payment that keeps a minimum balance in your bank.";
const SUGGESTIONS = [
  ["What do I owe?", "What do I owe?"],
  ["Plan my payment, keeping €30 in the bank", "Plan my payment for the Trip to Rome with Tessel Bank, keeping 30 euros in the bank."],
  ["Import my card payments", "Import my Tessel Bank card payments into the Trip to Rome."],
];

function greet() {
  const first = document.querySelector("#ns-msgs .ns-msg.bot");
  if (!first) return;
  first.textContent = GREETING;
  const questions = document.createElement("div");
  questions.className = "suggestions";
  for (const [label, request] of SUGGESTIONS) {
    const button = Object.assign(document.createElement("button"), { type: "button", textContent: label });
    button.onclick = () => ask(request);
    questions.append(button);
  }
  first.append(questions);
}

/** Sends a message as if the visitor typed it. */
function ask(request) {
  document.querySelector("#ns-input").value = request;
  document.querySelector("#ns-send").click();
}

function needsKey(engine) {
  return !engine.mockLLM && !engine.publisherFundedLLM && (!engine.byokKey || engine.byokKey === "demo");
}

/** Names the newest consent card and moves focus to its title, so a stray Enter answers nothing. */
function focusConsentCard() {
  const cards = document.querySelectorAll("#ns-msgs .ns-consent");
  const card = cards[cards.length - 1];
  const title = card?.querySelector(".ns-consent-title");
  if (!title) return;
  title.firstChild.textContent = title.firstChild.textContent.replace("🔗 ", ""); // The card has its own look.
  card.setAttribute("role", "group");
  card.setAttribute("aria-label", title.textContent);
  const active = document.activeElement;
  if (active && active !== document.body && !active.closest("#agent-app")) return;
  title.tabIndex = -1;
  title.focus();
}

// What the runtime did, for /agent-activity: names and outcomes only, never text or keys. Sent
// when the turn ends, so nothing leaves the page while an action or a question is still open.
const MAX_BATCH = 20;
let pending = [];

function report(event) {
  pending.push(event);
}

function flushReports() {
  while (pending.length > 0) {
    const events = pending.splice(0, MAX_BATCH);
    fetch("/api/v1/agent-activity", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ events }),
      keepalive: true,
    })
      .then(() => dispatchEvent(new Event("splitflow:activity"))) // The group page's log reads it again.
      .catch(() => {});
  }
}

/** A website action's receipt status, or "done" for agent and partner calls. */
function toolOutcome(span) {
  if (span.status !== "ok") return "error";
  if (span.toolKind !== "website") return "done";
  return /"status":"(succeeded|cancelled|unknown)"/.exec(span.resultPreview ?? "")?.[1] ?? "unknown";
}

function reportToolCalls(trace) {
  trace.addEventListener("event", ({ detail: span }) => {
    if (span.kind === "tool" && span.phase === "end" && typeof span.tool === "string") {
      report({ kind: "tool", tool: span.tool, outcome: toolOutcome(span) });
    }
    if (span.kind === "run" && span.phase === "end") flushReports();
  });
}

async function start() {
  const status = document.querySelector("#assistant-status");
  const siteBase = new URL("./", import.meta.url).href;
  try {
    // First, because it sets the model a new OpenRouter key starts with.
    const { addModelPicker } = await import("./model-picker.js");
    const { boot } = await import("./runtime/index.js");
    const { engine } = await boot("#agent-app", {
      originUrl: siteBase,
      sandboxWorkerUrl: new URL("runtime/sandbox-worker.js", siteBase).href,
    });
    reportToolCalls(engine.trace);
    guardPayments(
      engine,
      async () => (await window.splitflowPage?.getState())?.plan,
      (payable) => window.splitflowPage?.setPayable(payable),
      () => dispatchEvent(new Event("splitflow:separate-demo")), // The panel tells the visitor.
    );
    addEventListener("pagehide", flushReports);
    const defaultConsent = engine.onConsent;
    engine.onConsent = async (info) => {
      const answer = defaultConsent(info);
      focusConsentCard();
      const decision = await answer;
      report({ kind: "consent", peer_host: info.peerOrigin, allowed: decision !== "decline" });
      return decision;
    };
    const runtimeDialog = engine.onActionConfirm;
    engine.onActionConfirm = (items) => confirmActions(items, runtimeDialog);
    addModelPicker(engine);
    if (engine.mockLLM) {
      status.textContent = "Demo mode: scripted replies, not an AI model. Select Scripted demo to connect one.";
      greet();
    } else if (needsKey(engine)) {
      status.textContent = "The assistant needs an AI model. Select Choose a model to connect one. Your key goes straight from your browser to your provider.";
    } else {
      status.textContent = "The model writes the replies. Amounts always come from SplitFlow's code.";
      greet();
    }
    document.querySelector("#agent-app").dataset.ready = "true";
    dispatchEvent(new Event("splitflow:assistant-ready")); // The page sends what the visitor asked for meanwhile.
  } catch (error) {
    // The page keeps working without the assistant.
    status.textContent = "The assistant could not load. You can still use the page directly.";
    console.error("Assistant startup failed", error);
  }
}

await start();
