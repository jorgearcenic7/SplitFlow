// The models the picker offers (model-picker.js): the short list for OpenRouter, and any provider's full list.

/** OpenRouter's id for "any free model". It may pick one too small for these agents, so AUTOMATIC_MODELS replaces it. */
export const AUTOMATIC = "openrouter/free";

/** Free models able to follow the agents' steps, in the order OpenRouter tries them. Keep every one ":free". */
export const AUTOMATIC_MODELS = ["nvidia/nemotron-3.5-super-vl:free", "prime-intellect/intellect-4:free", "google/gemma-4-26b-a4b-it:free"];

/**
 * Puts those models in a chat request for Automatic. OpenRouter goes on to the next when one is busy or down.
 * The one that answered last goes first, so a conversation changes model only when it has to.
 */
export function chooseAutomatic(init, lastModel) {
  const body = JSON.parse(init.body);
  if (body.model !== AUTOMATIC) return init;
  const [model, ...models] = [...AUTOMATIC_MODELS].sort((a, b) => (b === lastModel) - (a === lastModel));
  return { ...init, body: JSON.stringify({ ...body, model, models }) };
}

/** `cost` is how many of the three coins are filled. */
export const SHORT_LIST = [
  { id: AUTOMATIC, name: "Automatic", note: "A free model, with others if it is busy", cost: 0 },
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
