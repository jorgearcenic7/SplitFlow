import type { NextConfig } from "next";
import { agentFileHeaders } from "../../tools/agent-file-headers";
import { securityHeaders } from "../../tools/security-headers";

// The bank SplitFlow talks to: its bridge runs in a hidden frame and "Reset demo" posts to it.
const OPENBANK_ORIGIN = process.env.OPENBANK_ORIGIN ?? "http://127.0.0.1:3001";

const nextConfig: NextConfig = {
  transpilePackages: ["@splitflow/domain"],
  // PGlite (local database) loads its own WebAssembly files, so Next.js must not bundle it.
  serverExternalPackages: ["@electric-sql/pglite"],
  // Root AGENTS.md is the single source of assistant rules; stop `next dev` writing per-app copies.
  agentRules: false,
  experimental: { agentUpgrade: false },
  async headers() {
    return [...securityHeaders({ frames: [OPENBANK_ORIGIN], forms: [OPENBANK_ORIGIN] }), ...agentFileHeaders("/splitflow.network.json")];
  },
};

export default nextConfig;
