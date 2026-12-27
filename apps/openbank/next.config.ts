import type { NextConfig } from "next";
import { agentFileHeaders } from "../../tools/agent-file-headers";
import { securityHeaders } from "../../tools/security-headers";

const nextConfig: NextConfig = {
  transpilePackages: ["@splitflow/domain"],
  // PGlite (local database) loads its own WebAssembly files, so Next.js must not bundle it.
  serverExternalPackages: ["@electric-sql/pglite"],
  // Root AGENTS.md is the single source of assistant rules; stop `next dev` writing per-app copies.
  agentRules: false,
  experimental: { agentUpgrade: false },
  async headers() {
    return [...securityHeaders(), ...agentFileHeaders("/tesselbank.network.json")];
  },
};

export default nextConfig;
