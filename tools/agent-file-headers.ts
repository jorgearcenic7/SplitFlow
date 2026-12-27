/** Public agent files that other sites and the conformance check read cross-origin, besides each site's network. */
const PUBLIC_AGENT_FILES = ["/agent-manifest.json", "/links.json", "/agent-mcp.json", "/.well-known/:file*"];

/** The headers of a site's agent files and runtime, for next.config.ts. Business endpoints under /api stay same-origin. */
export function agentFileHeaders(networkFile: string) {
  return [
    ...[networkFile, ...PUBLIC_AGENT_FILES].map((source) => ({
      source,
      headers: [{ key: "Access-Control-Allow-Origin", value: "*" }],
    })),
    {
      source: "/runtime/:path*",
      // The browser reuses the runtime between page loads. Short, because its file names never change.
      headers: [{ key: "Cache-Control", value: "public, max-age=600" }],
    },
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
}
