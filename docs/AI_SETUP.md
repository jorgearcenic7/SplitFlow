# Developer AI setup

## Models

| Use | Router | Notes |
| --- | --- | --- |
| Local development | Ollama, `http://localhost:11434/v1`, key `ollama` (dummy) | Bind to loopback only; never expose or proxy it |
| Visitors and judges | Their own key, any OpenAI-compatible endpoint (Otari, OpenAI, Anthropic) | Key goes browser → router only |
| Public default (no key) | Scripted demo at SplitFlow's `/api/demo-model/v1`, used by both sites | No AI and no cost; the UI labels its replies as scripted |

Pick a local model that reliably returns structured `tool_calls` (for example a Qwen 3.5 size that fits your RAM or
VRAM). Prose describing a call is a failure.

For the browser to reach local Ollama, allow only the dev origins:

```sh
OLLAMA_ORIGINS="http://localhost:3000,http://localhost:3001" ollama serve
```

A local-only router does not pass the conformance check (see [HACKATHON.md](HACKATHON.md#stage-one-conformance)).

## Official tooling

`pnpm agents:fetch` downloads the official repo into `.agentic-web/`, at the revision recorded in
[ROADMAP.md](ROADMAP.md#decisions-and-status).

Requires Node.js 22+ and Chrome or Chromium.

```sh
pnpm agents:fetch
# check that both networks match their .hocon and manifest
pnpm agents:check
# rebuild one after editing its .hocon
pnpm --filter @splitflow/splitflow agents:build
# serve a site locally for quick tests
node .agentic-web/skills/agentify-website/scripts/serve_site.mjs apps/splitflow/public
```

Conformance commands are in [TESTING.md](TESTING.md#conformance). Check each script's `--help` at the pinned revision,
since flags change.
