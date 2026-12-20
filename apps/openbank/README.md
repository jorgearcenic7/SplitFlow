# OpenBank

Simulated bank for the SplitFlow demo. **All accounts, people and money are synthetic.**
Amounts are integer cents. State is in memory for now and resets when the server restarts.

## API (`/api/v1`)

| Method and path | What it does |
| --- | --- |
| `GET /demo/snapshots/rome` | Demo payer's balance with `snapshot_id` and `expires_at`. A snapshot never authorizes a payment. |
| `GET /accounts/:id` | Account balance and ledger entries. |
| `POST /transfers` | Same-origin only, `Idempotency-Key` header required. Body: `from_account_id`, `to_account_id`, `amount_cents`, `reserve_cents`, `reference`. Refuses with 422 if the payer would keep less than the reserve. Same key and body replay the first transfer; same key with another body is 409. |

Errors use `{ error: { code, message, request_id } }`.

## Agent network

OpenBank publishes the `openbank` network (`public/agent-manifest.json`), which other agent sites
call at `<origin>/openbank`. Its bridge (`public/bridge/bridge-actions.js`) shares two actions, only
with the origins in `CALLERS`:

| Action | Effect | Where it runs |
| --- | --- | --- |
| `get_demo_balance` | read | Hidden frame on OpenBank's origin |
| `authorize_transfer` | irreversible | OpenBank's own window: the visitor sees amount, balance after and reserve, and confirms or cancels there |

Source of truth: `agents/openbank.hocon`. `public/runtime/` is the official runtime copied unchanged
from `cognizant-ai-labs/agentic-web` at the commit pinned in `tools/agentic-web.mjs`. Never edit the
generated files (`openbank.network.json`, `agent-mcp.json`, `.well-known/`,
`bridge/action-bridge.html`, `bridge/agent-manifest.json`); change the `.hocon` or the manifest and rebuild:

```bash
pnpm agents:fetch                                   # clone the pinned official repo into .agentic-web/
pnpm --filter @splitflow/openbank agents:build      # write the network and bridge files
pnpm --filter @splitflow/openbank agents:check      # verify they are up to date (CI runs this)
```

## Try it locally

Open OpenBank as `127.0.0.1` and SplitFlow as `localhost`, so they are different origins and the runtime
shows its consent card between them:

```bash
pnpm dev:openbank    # then open http://127.0.0.1:3001
node .agentic-web/skills/agentify-website/scripts/check_partner.mjs http://127.0.0.1:3001/openbank --origin http://localhost:3000
```

Deployed builds set `CALLERS` in `public/bridge/bridge-actions.js` from `SPLITFLOW_ORIGIN`: see
[docs/DEPLOY.md](../../docs/DEPLOY.md).
