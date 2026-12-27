import type { NextConfig } from "next";
import { securityHeaders } from "../../tools/security-headers";

// Public agent files that other sites and the conformance check read cross-origin.
// Business endpoints under /api stay same-origin.
const PUBLIC_AGENT_FILES = [
  "/agent-manifest.json",
  "/openreceipts.network.json",
  "/links.json",
  "/agent-mcp.json",
  "/.well-known/:file*",
];

const nextConfig: NextConfig = {
  transpilePackages: ["@splitflow/domain"],
  // PGlite (local database) loads its own WebAssembly files, so Next.js must not bundle it.
  serverExternalPackages: ["@electric-sql/pglite"],
  // Root AGENTS.md is the single source of assistant rules; stop `next dev` writing per-app copies.
  agentRules: false,
  experimental: { agentUpgrade: false },
  async headers() {
    return [
      ...securityHeaders(),
      ...PUBLIC_AGENT_FILES.map((source) => ({
        source,
        headers: [{ key: "Access-Control-Allow-Origin", value: "*" }],
      })),
      {
        source: "/runtime/sandbox-worker.js",
        headers: [
          {
            key: "Content-Security-Policy",
            value: "default-src 'none'; script-src blob:; connect-src 'none'; worker-src 'none'",
          },
        ],
      },
    ];
  },
};

export default nextConfig;
