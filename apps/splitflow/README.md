# SplitFlow

Shared expenses for groups. **All people, groups and money are synthetic.** Amounts are integer cents,
and state is in memory for now.

## Agent network

SplitFlow publishes the `splitflow` network (`public/agent-manifest.json`). Its assistant runs in the
visitor's browser on the visitor's own key, which goes straight to their provider and never to our server.

| Tool | Effect | What it does |
| --- | --- | --- |
| `website_get_my_debts` | read | What the current persona owes per group, and the saved payment plan. |
| `website_plan_payment` | read | Computes the payment with `payableNow` from `@splitflow/domain` (`src/lib/settlement.ts`) and saves the plan. Moves no money. |
| `openbank` (partner) | via OpenBank | Asks OpenBank's network for the balance, then sends the plan's `bankRequest`. The visitor allows each call on a consent card, and confirms the payment in OpenBank's own window. |

The assistant only copies amounts between tools: the plan computes them in code, and OpenBank checks the
balance and reserve again before it pays. A visitor message may call each partner once, so planning and
paying are two messages: **Pay with OpenBank** asks for the plan, and **Send to OpenBank** pays it.

Source of truth: `agents/splitflow.hocon`. `public/runtime/` is the official runtime, unchanged. Never edit
the generated files (`splitflow.network.json`, `agent-mcp.json`, `.well-known/`, `bridge/`):

```bash
pnpm agents:fetch
pnpm --filter @splitflow/splitflow agents:build
pnpm --filter @splitflow/splitflow agents:check
```

## Try it locally

SplitFlow must be `localhost` and OpenBank `127.0.0.1`, so they are different origins:

```bash
pnpm build && pnpm --filter @splitflow/openbank start   # http://127.0.0.1:3001
pnpm --filter @splitflow/splitflow start                # http://localhost:3000
node .agentic-web/conformance/check_site.mjs http://localhost:3000/ --local-site
```

On Linux as root, Chrome refuses to start; run the check as a normal user. Before deploying, replace
`http://127.0.0.1:3001/openbank` in the `.hocon` (`tools`, `link_labels`) and the manifest's `allowed_peers`
with OpenBank's https URL, rebuild, and add SplitFlow's https origin to `CALLERS` in OpenBank's
`public/bridge/bridge-actions.js`.
