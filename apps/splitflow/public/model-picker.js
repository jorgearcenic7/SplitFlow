// The model picker in the chat's input bar. The runtime keeps the visitor's key and setups (runtime/byok.js) and
// this file only chooses among them, so the key still goes from the browser to the provider and nowhere else.

import { AUTOMATIC, chooseAutomatic, COST_LABELS, modelName, readCatalog, searchModels, SHORT_LIST } from "./model-catalog.js";
import { guessByokProfileName, loadByokStore, saveTabByokSetup, selectByokProfile, upsertByokProfile } from "./runtime/byok.js";
import { OpenRouterConnect } from "./runtime/openrouter-connect.js";

// What a new OpenRouter key starts with. The runtime's own default is one free model, which is often busy.
OpenRouterConnect.MODEL = AUTOMATIC;

// The runtime sends one model per request and has no option for alternatives, so they are added on the way out.
const OPENROUTER_CHAT = `${OpenRouterConnect.ROUTER}/chat/completions`;
const browserFetch = globalThis.fetch;
let lastModel;
globalThis.fetch = (url, init) => browserFetch(url, url === OPENROUTER_CHAT ? chooseAutomatic(init, lastModel) : init);

const MAX_RESULTS = 30;
const DESKTOP = matchMedia("(min-width: 64rem)"); // Where the assistant sits next to the page.

function el(tag, className, ...children) {
  const node = Object.assign(document.createElement(tag), { className });
  node.append(...children);
  return node;
}

function button(className, onClick, ...children) {
  const node = el("button", className, ...children);
  node.type = "button";
  node.onclick = onClick;
  return node;
}

function option({ name, note, cost }, selected, onClick) {
  const row = button("model-option", onClick, el("strong", "", name), el("small", "", note));
  if (cost !== undefined) {
    const coins = el("span", "model-coins", ...[1, 2, 3].map((coin) => el("i", coin <= cost ? "on" : "")));
    row.append(el("span", "model-cost", coins, COST_LABELS[cost]));
  }
  if (selected) row.setAttribute("aria-current", "true");
  return row;
}

/** Adds the picker to the chat that boot() mounted for this engine. */
export function addModelPicker(engine) {
  const root = document.querySelector("#agent-app");
  const bar = root.querySelector(".ns-inputbar");
  const router = engine.top.llm.baseUrl;
  const connected = !engine.mockLLM && !!engine.byokKey && engine.byokKey !== "demo";
  const onOpenRouter = connected && router === OpenRouterConnect.ROUTER;
  const isCurrent = (profile) => connected && profile.key === engine.byokKey;
  let catalog;
  engine.trace.addEventListener("event", ({ detail: span }) => {
    if (span.kind === "model_call" && span.phase === "end" && span.respModel) lastModel = span.respModel;
  });

  const label = el("span", "");
  const pill = button("model-pill", () => panel.togglePopover(), label);
  pill.setAttribute("aria-haspopup", "dialog");
  const panel = el("div", "model-picker");
  panel.popover = "auto";
  panel.setAttribute("role", "dialog");
  panel.setAttribute("aria-label", "Choose a model");

  const currentName = () => {
    if (engine.mockLLM) return "Scripted demo";
    if (!connected) return "Choose a model";
    return engine.modelOverride ? modelName(engine.modelOverride) : "Site's model";
  };
  const showCurrent = () => {
    label.textContent = currentName();
    pill.setAttribute("aria-label", connected || engine.mockLLM ? `Model: ${currentName()}` : currentName());
  };

  /** The next message uses the model, with the same provider and key, so the page and the chat stay. */
  function useModel(id) {
    const before = engine.modelOverride;
    const setup = { key: engine.byokKey, router, model: id };
    const saved = loadByokStore().profiles.find((p) => isCurrent(p) && p.router === router);
    const { profile } = upsertByokProfile({ name: guessByokProfileName(setup), ...saved, ...setup });
    saveTabByokSetup(profile);
    engine.modelOverride = id;
    // The runtime checks its settings form before each message, and shows the model in two more places.
    root.querySelector("#ns-model").value = id;
    for (const shown of [root.querySelector("#ns-in-use"), root.querySelector("#ns-profile").selectedOptions[0]]) {
      if (before && shown) shown.textContent = shown.textContent.replace(before, id);
    }
    showCurrent();
    panel.hidePopover();
  }

  /** Another provider, or the demo when there is no profile, needs a new start. */
  function useSetup(profile) {
    selectByokProfile(profile?.id ?? "");
    saveTabByokSetup(profile);
    location.reload();
  }

  function openKeyForm() {
    panel.hidePopover();
    root.querySelector(".ns-settings").open = true;
    const key = root.querySelector("#ns-key");
    key.scrollIntoView({ block: "center" });
    key.focus();
  }

  const heading = (text) => {
    const close = button("model-close", () => panel.hidePopover());
    close.setAttribute("aria-label", "Close");
    return el("header", "", el("h3", "", text), close);
  };

  function connectCard() {
    const connect = root.querySelector("#ns-connect-openrouter");
    if (!connect) return ""; // The sign-in needs https and a page of its own.
    return el(
      "section",
      "model-connect",
      el("strong", "", "Use a real AI model"),
      el("p", "", "Sign in to OpenRouter and pick any model, including free ones. There is no key to copy."),
      button("", () => connect.click(), "Connect with OpenRouter"),
    );
  }

  function showChoices() {
    const demo = { name: "Scripted demo", note: "Works now, no account. Replies are not written by an AI.", cost: 0 };
    const others = loadByokStore().profiles.filter((p) => p.key && !isCurrent(p));
    const rows = [heading("Choose a model")];
    if (connected) {
      const provider = loadByokStore().profiles.find(isCurrent)?.name ?? new URL(router).host;
      rows.push(el("p", "model-provider", `${provider} connected`));
      const current = engine.modelOverride;
      const models = onOpenRouter ? [...SHORT_LIST] : [];
      if (!models.some((model) => model.id === current)) models.unshift({ name: currentName(), note: current || "Set by this site" });
      rows.push(...models.map((model) => option(model, !model.id || model.id === current, () => (model.id ? useModel(model.id) : panel.hidePopover()))));
      rows.push(button("model-link model-search-link", showSearch, "Search all models"), el("hr", ""));
    } else {
      if (engine.mockLLM) rows.push(option(demo, true, () => panel.hidePopover()));
      rows.push(connectCard());
    }
    rows.push(...others.map((p) => button("model-link", () => useSetup(p), `Use ${p.name}${p.model ? `, ${modelName(p.model)}` : ""}`)));
    rows.push(button("model-link", openKeyForm, connected ? "Use another provider or key" : "I already have an API key"));
    if (connected) rows.push(button("model-link", () => useSetup(null), "Back to the free scripted demo"));
    else rows.push(el("p", "model-note", "Your key goes straight from this browser to your provider. SplitFlow never receives it."));
    panel.replaceChildren(...rows);
  }

  /** OpenRouter's list is public. Other providers want the visitor's key, which only they get. */
  async function loadCatalog() {
    const headers = onOpenRouter ? {} : { Authorization: `Bearer ${engine.byokKey}` };
    const response = await fetch(`${router}/models`, { headers });
    if (!response.ok) throw new Error(`The model list answered ${response.status}`);
    return readCatalog(await response.json());
  }

  async function showSearch() {
    const input = Object.assign(el("input", "model-search"), { type: "search", placeholder: "Model or company" });
    input.setAttribute("aria-label", "Search models");
    const results = el("div", "model-results", el("p", "model-note", "Loading models…"));
    panel.replaceChildren(heading("Search all models"), input, results, button("model-link model-back", showChoices, "Back"));
    input.focus();
    try {
      catalog ??= await loadCatalog();
    } catch {
      results.replaceChildren(el("p", "model-note", "The model list could not be loaded. You can type a model's name in AI model settings, below the chat."));
      return;
    }
    const show = () => {
      const found = searchModels(catalog, input.value);
      const rows = found.slice(0, MAX_RESULTS).map((model) => option(model, model.id === engine.modelOverride, () => useModel(model.id)));
      if (found.length === 0) rows.push(el("p", "model-note", "No model matches."));
      if (found.length > MAX_RESULTS) rows.push(el("p", "model-note", `${found.length - MAX_RESULTS} more. Type to narrow the list.`));
      results.replaceChildren(...rows);
    };
    input.oninput = show;
    show();
  }

  /** Phones get a sheet from CSS alone. On desktop the panel opens above the input bar. */
  function place() {
    const { left, top, width } = bar.getBoundingClientRect();
    panel.style.cssText = DESKTOP.matches ? `left:${left - 8}px;width:${width + 16}px;bottom:${innerHeight - top + 12}px;max-height:${Math.max(top - 24, 280)}px` : "";
  }
  panel.addEventListener("beforetoggle", ({ newState }) => {
    pill.setAttribute("aria-expanded", String(newState === "open"));
    if (newState !== "open") return;
    showChoices();
    place();
  });
  for (const type of ["resize", "scroll"]) addEventListener(type, () => DESKTOP.matches && panel.hidePopover());

  // The running turn keeps its model, so the picker waits for it to end.
  new MutationObserver(() => {
    pill.disabled = bar.dataset.turnActive === "true";
    if (pill.disabled) panel.hidePopover();
  }).observe(bar, { attributeFilter: ["data-turn-active"] });

  // A failed turn is often a busy or slow model, so offer another one right there.
  const messages = root.querySelector("#ns-msgs");
  new MutationObserver((changes) => {
    for (const node of changes.flatMap((change) => [...change.addedNodes])) {
      if (!node.matches?.(".ns-msg.bot") || !node.textContent.startsWith("⚠️")) continue;
      node.append(button("model-retry", () => panel.showPopover(), "Choose another model"));
      messages.scrollTop = messages.scrollHeight;
    }
  }).observe(messages, { childList: true });

  showCurrent();
  bar.querySelector("#ns-input").after(pill);
  document.body.append(panel);
}
