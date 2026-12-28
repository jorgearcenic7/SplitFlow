import { expect, it } from "vitest";
// @ts-expect-error The page's scripts are plain JavaScript without types.
import { costOf, modelName, readCatalog, searchModels } from "../../public/model-catalog.js";

it("names a model without its company or its free tag", () => {
  expect(["openrouter/free", "z-ai/glm-5.3:free", "models/gemini-3.8-flash", "gpt-5.5"].map(modelName)).toEqual(["Automatic", "glm-5.3", "gemini-3.8-flash", "gpt-5.5"]);
});

it("turns a price into coins, and an unknown price into none", () => {
  expect(["0", "0.0000005", "0.000005", "0.00002", "-1", undefined].map(costOf)).toEqual([0, 1, 2, 3, undefined, undefined]);
});

it("lists only models that can call tools, or whose provider does not say", () => {
  const data = [
    { id: "a/tools", name: "A: Tools", supported_parameters: ["tools"], pricing: { completion: "0" } },
    { id: "b/text", supported_parameters: ["temperature"] },
    { id: "c-unknown" },
  ];
  const models = readCatalog({ data });
  expect(models).toEqual([
    { id: "a/tools", name: "A: Tools", note: "a/tools", cost: 0 },
    { id: "c-unknown", name: "c-unknown", note: "c-unknown", cost: undefined },
  ]);
  expect(searchModels(models, "tools A").map(({ id }: { id: string }) => id)).toEqual(["a/tools"]);
  expect(readCatalog(null)).toEqual([]);
});
