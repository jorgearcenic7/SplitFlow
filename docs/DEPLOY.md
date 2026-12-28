# Deploy

SplitFlow and Tessel Bank are two Vercel projects from this repository, each on its own HTTPS origin.
Tessel Bank was first called OpenBank: its folder and `OPENBANK_ORIGIN` keep that name so the Vercel settings still work.

## Vercel projects

| Setting | SplitFlow | Tessel Bank |
| --- | --- | --- |
| Root Directory | `apps/splitflow` | `apps/openbank` |
| Framework | Next.js (from `vercel.json`) | Next.js (from `vercel.json`) |
| Build Command | `pnpm build:vercel` (from `vercel.json`): migrate, set origins, build | `pnpm build:vercel` (from `vercel.json`): migrate, set origins, build |
| Function region | `fra1`, Frankfurt (from `vercel.json`): next to the Neon database, so move both together | `fra1` (same) |
| Install Command | default (`pnpm install`) | default (`pnpm install`) |
| Include files outside the Root Directory | on (default) | on (default) |

## Environment variables

Set both in **both** projects (Production), as origins: `https`, no path, no trailing slash.

| Name | Example |
| --- | --- |
| `SPLITFLOW_ORIGIN` | `https://splitflow.vercel.app` |
| `OPENBANK_ORIGIN` | `https://tessel-splitflow.vercel.app` |

They are public URLs, not secrets. Use the production domain, not a per-deployment preview URL.

Tessel Bank also uses `SPLITFLOW_ORIGIN` to verify payment intents with SplitFlow's backend, and SplitFlow uses
`OPENBANK_ORIGIN` to ask Tessel Bank's backend which transfer paid an intent. Secrets, server only:

| Name | Project | What |
| --- | --- | --- |
| `DATABASE_URL` | both | Neon Postgres connection string (the Vercel Neon integration sets it). Each app uses its own schema. |
| `S2S_SECRET` | both, same value | Bearer token for the S2S calls: Tessel Bank → SplitFlow `/api/v1/internal/intents/:id`, SplitFlow → Tessel Bank `/api/v1/internal/transfers/by-intent/:id`. Generate with `openssl rand -hex 32`. |

On Vercel the apps refuse to start without them. `build:vercel` applies pending migrations (`db:migrate`) before it
builds, so a build fails loudly if the database is unreachable. Each app keeps its own migrations table.

## What the build does

The committed agent files name the local origins (`http://localhost:3000`, `http://127.0.0.1:3001`).
`build:vercel` runs [`tools/set-origins.mjs`](../tools/set-origins.mjs) first, which replaces them with the
variables above in:

- `apps/openbank/public/bridge/bridge-actions.js` (`PAYMENT_CALLERS`: who may start a payment at Tessel Bank)
- `apps/splitflow/agents/splitflow.hocon` (`tools`, `link_labels`: the partner SplitFlow calls)
- `apps/splitflow/public/agent-manifest.json` (`allowed_peers`)
- both sites' `public/agent-manifest.json` (`llm_router.base_url`: SplitFlow's scripted demo model)

SplitFlow's build then fetches agentic-web and rebuilds `splitflow.network.json` with `agents:build`, so the
generated file is never edited by hand. Nothing is committed back.

## Check the live sites

```bash
pnpm agents:fetch
node .agentic-web/conformance/check_site.mjs https://<splitflow-domain>/
node .agentic-web/conformance/check_site.mjs https://<openbank-domain>/
```

## Change the bank's domain

1. Add the new domain to the bank's Vercel project, and keep the old one.
2. Set `OPENBANK_ORIGIN` to the new origin in both projects.
3. Redeploy SplitFlow, the only one that uses it. Until that finishes, it keeps calling the old domain, which still works.
4. Run the checks above and one payment.
