import { unstable_getResponseFromNextConfig } from "next/experimental/testing/server";
import { expect, it } from "vitest";
import nextConfig from "./next.config";

it("lets the page call any model provider, and frame and post to Tessel Bank only", async () => {
  const { headers } = await unstable_getResponseFromNextConfig({ url: "https://splitflow.example/groups/rome", nextConfig });
  const policy = headers.get("content-security-policy")?.split("; ");

  expect(policy).toContain("connect-src 'self' https: http://localhost:* http://127.0.0.1:*");
  expect(policy).toContain("frame-src 'self' http://127.0.0.1:3001");
  expect(policy).toContain("form-action 'self' http://127.0.0.1:3001");
  expect(policy).toContain("frame-ancestors 'none'");
});
