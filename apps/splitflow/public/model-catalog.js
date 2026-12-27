// The models the picker offers (model-picker.js): the short list for OpenRouter, and any provider's full list.

/** OpenRouter's router for free models. It picks one that supports what the request needs, tools included. */
export const AUTOMATIC = "openrouter/free";

/** `cost` is how many of the three coins are filled. */
export const SHORT_LIST = [
  { id: AUTOMATIC, name: "Automatic", note: "Finds a free model for you", cost: 0 },
  { id: "openai/gpt-6-luna", name: "GPT-6 Luna", note: "For everyday questions", cost: 1 },
  { id: "anthropic/claude-opus-5.5", name: "Claude Opus 5.5", note: "For harder requests", cost: 3 },
];

export const COST_LABELS = ["Free", "Low cost", "Medium cost", "Higher cost"];

/** A short name for a model id: "z-ai/glm-5.3:free" is "glm-5.3". */
export function modelName(id) {
  return SHORT_LIST.find((model) => model.id === id)?.name ?? id.split("/").at(-1).replace(/:free$/, "");
}

/** Coins for a price per output token in dollars, as OpenRouter lists it. Undefined when it lists none. */
export function costOf(price) {
  const perMillion = Number.parseFloat(price) * 1e6;
  if (!(perMillion >= 0)) return undefined;
  if (perMillion === 0) return 0;
  if (perMillion <= 1) return 1;
  return perMillion <= 10 ? 2 : 3;
}

/** Reads a provider's /models answer. Models listed as unable to call tools are left out: the agents need tools. */
export function readCatalog(body) {
  return (Array.isArray(body?.data) ? body.data : [])
    .filter(({ id, supported_parameters: supported }) => typeof id === "string" && (!Array.isArray(supported) || supported.includes("tools")))
    .map(({ id, name, pricing }) => ({ id, name: typeof name === "string" ? name : modelName(id), note: id, cost: costOf(pricing?.completion) }));
}

export function searchModels(models, query) {
  const words = query.toLowerCase().split(/\s+/).filter(Boolean);
  return models.filter(({ id, name }) => words.every((word) => `${id} ${name}`.toLowerCase().includes(word)));
}
