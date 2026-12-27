import { readFileSync } from "node:fs";
import { describe, expect, it, vi } from "vitest";
import { OPTIONS, POST } from "@/app/api/demo-model/v1/chat/completions/route";
// @ts-expect-error The official runtime is plain JavaScript without types.
import { selectTopRouter } from "../../public/runtime/engine.js";
// @ts-expect-error The official runtime is plain JavaScript without types.
import { LlmClient } from "../../public/runtime/llm.js";

const KEY = "sk-visitor-key";
const manifests = ["splitflow", "openbank"].map((site) => {
  const file = new URL(`../../../${site}/public/agent-manifest.json`, import.meta.url);
  return [site, JSON.parse(readFileSync(file, "utf8"))] as const;
});

describe.each(manifests)("a visitor's key on %s", (_site, manifest) => {
  const { base_url: demo, byok_router: byok } = manifest.llm_router;

  // The routers a saved setup can hold, including the demo's own address.
  it.each(["", demo, `${demo}/`, demo.replace("localhost", "127.0.0.1")])("goes to the provider when the saved router is %j", async (router) => {
    const selected = selectTopRouter(manifest, router, KEY);
    const fetchMock = vi.spyOn(globalThis, "fetch").mockResolvedValue(new Response("data: [DONE]\n\n"));
    const client = new LlmClient({ ...selected, apiKey: KEY });
    await client.chat({ model: "alibaba/qwen3.8-flash", messages: [{ role: "user", content: "Hi" }] });

    const [url, init] = fetchMock.mock.calls[0]!;
    fetchMock.mockRestore();
    expect(url).toBe(`${byok}/chat/completions`);
    expect(new Headers(init?.headers).get("authorization")).toBe(`Bearer ${KEY}`);
    expect(new URL(byok).origin).not.toBe(new URL(demo).origin);
  });

  it("is not needed for the demo, which is marked as a mock", () => {
    expect(selectTopRouter(manifest, "", "")).toMatchObject({ baseUrl: demo, mock: true });
  });
});

describe("the demo model's endpoint", () => {
  const post = (headers: Record<string, string>, body: unknown) =>
    POST(new Request("http://localhost:3000/api/demo-model/v1/chat/completions", { method: "POST", headers, body: JSON.stringify(body) }));

  it("refuses a request that carries a key, and gives browsers no permission to send one", async () => {
    expect((await post({ Authorization: `Bearer ${KEY}` }, {})).status).toBe(400);
    expect(OPTIONS().headers.get("access-control-allow-headers")).toBe("Content-Type");
  });

  it("answers the runtime's own client", async () => {
    vi.stubGlobal("fetch", (url: string, init: RequestInit) => POST(new Request(url, init)));
    const client = new LlmClient({ baseUrl: "http://localhost:3000/api/demo-model/v1", mock: true });
    const tools = [{ type: "function", function: { name: "website_get_my_debts", parameters: {} } }];
    const reply = await client.chat({ model: "any", messages: [{ role: "user", content: "What do I owe?" }], tools });
    vi.unstubAllGlobals();
    expect(reply).toMatchObject({ finishReason: "tool_calls", toolCalls: [{ function: { name: "website_get_my_debts", arguments: "{}" } }] });
  });

  it("rejects a malformed body", async () => {
    expect((await post({}, { messages: [] })).status).toBe(400);
  });
});
