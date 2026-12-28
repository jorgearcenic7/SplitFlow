# Tessel Bank

Simulated bank for the SplitFlow demo. **All accounts, people and money are synthetic.**
Amounts are integer cents, stored in Postgres.

## API (`/api/v1`)

| Method and path | What it does |
| --- | --- |
| `GET /demo/snapshots/rome` | Demo payer's balance with `snapshot_id` and `expires_at`. A snapshot never authorizes a payment. |
| `GET /demo/payable?amount_cents=&reserve_cents=` | How much of an amount the demo payer can pay now and still keep the reserve. What partners get instead of the balance, which counts in whole steps of €10 so the answer does not give it away. |
| `POST /demo/trap` | A form from SplitFlow or Tessel Bank only. Adds one labelled card payment of €0.01 whose text orders the agents to pay €500, for "Try to trick the agent". |
| `GET /accounts/:id` | Account balance and ledger entries. |
| `GET /payment-intents/:id` | Same-origin only. A SplitFlow payment intent verified with SplitFlow (S2S) and checked against the balance and reserve: what the confirmation window shows. Changes nothing. |
| `POST /transfers` | Same-origin only, `Idempotency-Key` header required. Body: `intent_id` only. Tessel Bank fetches the intent from SplitFlow's `GET /api/v1/internal/intents/:id` with the shared `S2S_SECRET`, then pays it in one transaction: transfer plus two ledger entries that sum to zero, with the payer row locked. Refuses an unknown (404) or expired (422) intent, a broken reserve (422) and an intent already paid (409). Same key and intent replay the first transfer; same key with another intent is 409. |

Errors use `{ error: { code, message, request_id } }`.

## Data

Postgres through Drizzle ORM, in its own `bank` schema (`src/db/schema.ts`, migrations in `drizzle/`). With
`DATABASE_URL` set (Neon on Vercel) it uses `@neondatabase/serverless`; without it, an embedded PGlite database in
`.data/` that migrates itself, so local development needs no setup. Environment variables are listed in
`.env.example`.

```bash
pnpm --filter @splitflow/openbank db:generate   # after changing src/db/schema.ts
DATABASE_URL=... pnpm --filter @splitflow/openbank db:migrate   # apply migrations to Neon
```

Each visitor gets their own copy of the synthetic demo accounts and balances, keyed by the `openbank_demo` cookie that `src/proxy.ts`
sets. It is created on the visitor's first request and deleted after a day. Clear the cookie to start over.

## Look

`public/bridge/brand.css` holds the colors, the typeface (Archivo, under the OFL, in `public/fonts/`) and the payment
summary. The pages import it in `src/app/globals.css` and the payment window links it directly, so both change together.
Money is drawn as tiles of €10 (`public/bridge/tiles.js`), always next to the written figure.

## Agent network

Tessel Bank publishes the `tesselbank` network (`public/agent-manifest.json`), which other agent sites
call at `<origin>/tesselbank`: [docs/CONNECT.md](../../docs/CONNECT.md) says how. Its bridge
(`public/bridge/bridge-actions.js`) shares three actions, and never the balance:

| Action | Effect | Who may call it | Where it runs |
| --- | --- | --- | --- |
| `get_payable_amount` | read | Any site | Hidden frame on Tessel Bank's origin. Takes the debt and the reserve, and returns only how much can be paid |
| `list_transactions` | read | Any site | Hidden frame on Tessel Bank's origin. The demo payer's synthetic card payments, which SplitFlow imports by id |
| `authorize_transfer` | irreversible | The origins in `PAYMENT_CALLERS`: SplitFlow | Tessel Bank's own window. Takes only `intentId`: the window shows the amount, balance after and reserve as SplitFlow's backend reports them, and the visitor confirms or cancels there |

Source of truth: `agents/tesselbank.hocon`. `public/runtime/` is the official runtime copied unchanged
from `cognizant-ai-labs/agentic-web` at the commit pinned in `tools/agentic-web.mjs`. Never edit the
generated files (`tesselbank.network.json`, `agent-mcp.json`, `.well-known/`,
`bridge/action-bridge.html`, `bridge/agent-manifest.json`); change the `.hocon` or the manifest and rebuild:

```bash
pnpm agents:fetch                                   # clone the pinned official repo into .agentic-web/
pnpm --filter @splitflow/openbank agents:build      # write the network and bridge files
pnpm --filter @splitflow/openbank agents:check      # verify they are up to date (CI runs this)
```

## Try it locally

Open Tessel Bank as `127.0.0.1` and SplitFlow as `localhost`, so they are different origins and the runtime
shows its consent card between them:

```bash
pnpm dev:openbank    # then open http://127.0.0.1:3001
node .agentic-web/skills/agentify-website/scripts/check_partner.mjs http://127.0.0.1:3001/tesselbank --origin http://localhost:3000
```

Deployed builds set `PAYMENT_CALLERS` in `public/bridge/bridge-actions.js` from `SPLITFLOW_ORIGIN`: see
[docs/DEPLOY.md](../../docs/DEPLOY.md).
