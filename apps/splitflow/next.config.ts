import type { NextConfig } from "next";
import { securityHeaders } from "../../tools/security-headers";

// Public agent files that other sites and the conformance check read cross-origin.
const PUBLIC_AGENT_FILES = [
  "/agent-manifest.json",
  "/splitflow.network.json",
  "/links.json",
  "/agent-mcp.json",
  "/.well-known/:file*",
];

// The bank SplitFlow talks to: its bridge runs in a hidden frame and "Reset demo" posts to it.
const OPENBANK_ORIGIN = process.env.OPENBANK_ORIGIN ?? "http://127.0.0.1:3001";
// The receipts site: its bridge runs in a hidden frame too. The page reads receipts from it, which connect-src allows.
const OPENRECEIPTS_ORIGIN = process.env.OPENRECEIPTS_ORIGIN ?? "http://127.0.0.1:3002";

const nextConfig: NextConfig = {
  transpilePackages: ["@splitflow/domain"],
  // PGlite (local database) loads its own WebAssembly files, so Next.js must not bundle it.
  serverExternalPackages: ["@electric-sql/pglite"],
  // Root AGENTS.md is the single source of assistant rules; stop `next dev` writing per-app copies.
  agentRules: false,
  experimental: { agentUpgrade: false },
  async headers() {
    return [
      ...securityHeaders({ frames: [OPENBANK_ORIGIN, OPENRECEIPTS_ORIGIN], forms: [OPENBANK_ORIGIN] }),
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
