# Deploy

SplitFlow, OpenBank and OpenReceipts are three Vercel projects from this repository, each on its own HTTPS origin.

## Vercel projects

| Setting | SplitFlow | OpenBank | OpenReceipts |
| --- | --- | --- | --- |
| Root Directory | `apps/splitflow` | `apps/openbank` | `apps/openreceipts` |
| Framework | Next.js (from `vercel.json`) | Next.js (from `vercel.json`) | Next.js (from `vercel.json`) |
| Build Command | `pnpm build:vercel` (from `vercel.json`): migrate, set origins, build | same | same |
| Install Command | default (`pnpm install`) | default | default |
| Include files outside the Root Directory | on (default) | on (default) | on (default) |

## Environment variables

Set these in **every** project (Production), as origins: `https`, no path, no trailing slash.

| Name | Example |
| --- | --- |
| `SPLITFLOW_ORIGIN` | `https://splitflow.vercel.app` |
| `OPENBANK_ORIGIN` | `https://openbank.vercel.app` |
| `OPENRECEIPTS_ORIGIN` | `https://openreceipts.vercel.app` |

They are public URLs, not secrets. Use the production domain, not a per-deployment preview URL.

OpenBank also uses `SPLITFLOW_ORIGIN` to verify payment intents with SplitFlow's backend, and SplitFlow uses
`OPENBANK_ORIGIN` to ask OpenBank's backend which transfer paid an intent; OpenReceipts uses `OPENBANK_ORIGIN` to read the card payment a match names. Secrets, server only:

| Name | Project | What |
| --- | --- | --- |
| `DATABASE_URL` | all three | Neon Postgres connection string (the Vercel Neon integration sets it). Each app uses its own schema (`splitflow`, `bank`, `receipts`). |
| `S2S_SECRET` | all three, same value | Bearer token for the S2S calls: OpenBank → SplitFlow `/api/v1/internal/intents/:id`, SplitFlow → OpenBank `/api/v1/internal/transfers/by-intent/:id`, OpenReceipts → OpenBank `/api/v1/internal/transactions/:id`. Generate with `openssl rand -hex 32`. |

On Vercel the apps refuse to start without them. `build:vercel` applies pending migrations (`db:migrate`) before it
builds, so a build fails loudly if the database is unreachable. Each app keeps its own migrations table.

## What the build does

The committed agent files name the local origins (`http://localhost:3000`, `http://127.0.0.1:3001`,
`http://127.0.0.1:3002`).
`build:vercel` runs [`tools/set-origins.mjs`](../tools/set-origins.mjs) first, which replaces them with the
variables above in:

- `apps/openbank/public/bridge/bridge-actions.js` (`CALLERS`: who may call OpenBank's bridge)
- `apps/openreceipts/public/bridge/bridge-actions.js` (`CALLERS`: who may call OpenReceipts' bridge)
- `apps/splitflow/agents/splitflow.hocon` (`tools`, `link_labels`: the partners SplitFlow calls)
- `apps/splitflow/public/agent-manifest.json` (`allowed_peers`)
- `apps/splitflow/src/lib/receipts.ts` (`OPENRECEIPTS_ORIGIN`: where the page reads receipts)
- every site's `public/agent-manifest.json` (`llm_router.base_url`: SplitFlow's scripted demo model)

SplitFlow's build then fetches agentic-web and rebuilds `splitflow.network.json` with `agents:build`, so the
generated file is never edited by hand. Nothing is committed back.

## Check the live sites

```bash
pnpm agents:fetch
node .agentic-web/conformance/check_site.mjs https://<splitflow-domain>/
node .agentic-web/conformance/check_site.mjs https://<openbank-domain>/
node .agentic-web/conformance/check_site.mjs https://<openreceipts-domain>/
```
