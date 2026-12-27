import { unstable_getResponseFromNextConfig } from "next/experimental/testing/server";
import { describe, expect, it } from "vitest";
import nextConfig from "./next.config";

const headersOf = async (path: string) =>
  (await unstable_getResponseFromNextConfig({ url: `https://receipts.example${path}`, nextConfig })).headers;

describe("response headers", () => {
  it("lets no site frame OpenReceipts' pages, but lets partners frame the bridge", async () => {
    expect((await headersOf("/")).get("content-security-policy")).toContain("frame-ancestors 'none'");
    expect((await headersOf("/bridge/action-bridge.html")).get("content-security-policy")).not.toContain("frame-ancestors");
  });

  it("keeps the agent files readable from other sites, and the API same-origin", async () => {
    expect((await headersOf("/openreceipts.network.json")).get("access-control-allow-origin")).toBe("*");
    expect((await headersOf("/api/v1/matches")).has("access-control-allow-origin")).toBe(false);
  });
});
