import { unstable_getResponseFromNextConfig } from "next/experimental/testing/server";
import { describe, expect, it } from "vitest";
import nextConfig from "./next.config";

const headersOf = async (path: string) =>
  (await unstable_getResponseFromNextConfig({ url: `https://bank.example${path}`, nextConfig })).headers;

describe("response headers", () => {
  it("lets no site frame Tessel Bank's pages", async () => {
    expect((await headersOf("/")).get("content-security-policy")).toContain("frame-ancestors 'none'");
  });

  it("lets partner sites frame the bridge, which runs no inline scripts", async () => {
    const headers = await headersOf("/bridge/action-bridge.html");
    expect(headers.get("content-security-policy")).toBe(
      "default-src 'self'; form-action 'none'; base-uri 'none'; object-src 'none'",
    );
    expect(headers.has("x-frame-options")).toBe(false);
  });

  it("keeps the agent files readable from other sites, and nothing else", async () => {
    for (const path of ["/agent-manifest.json", "/tesselbank.network.json", "/.well-known/nsdeploy.json"]) {
      expect((await headersOf(path)).get("access-control-allow-origin")).toBe("*");
    }
    expect((await headersOf("/api/v1/transfers")).has("access-control-allow-origin")).toBe(false);
  });

  it("lets the browser reuse the runtime between page loads", async () => {
    expect((await headersOf("/runtime/index.js")).get("cache-control")).toBe("public, max-age=600");
  });

  it("keeps the sandbox worker offline", async () => {
    expect((await headersOf("/runtime/sandbox-worker.js")).get("content-security-policy")).toContain("connect-src 'none'");
  });
});
