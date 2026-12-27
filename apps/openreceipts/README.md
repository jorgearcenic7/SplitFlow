# OpenReceipts

Simulated receipts service for the SplitFlow demo. **All merchants, receipts and payments are synthetic.**
Amounts are integer cents.

## API (`/api/v1`)

| Method and path | What it does |
| --- | --- |
| `GET /demo/receipts/:id` | A demo receipt: lines (`line_id`, `description`, `quantity`, `unit_price_cents`, `line_total_cents`) and `total_cents`. Public (`Access-Control-Allow-Origin: *`): synthetic data with nothing about the visitor. |
| `POST /matches` | Same-origin only. Body: `receipt_id` and `bank_tx_ref`, the id of an OpenBank card payment (`tx_...`). OpenReceipts reads that payment from OpenBank's `GET /api/v1/internal/transactions/:id` (S2S, `S2S_SECRET`) and compares it with the receipt: same amount and same day in Rome is `high`, same amount on another day is `medium`, another amount is refused (422). Unknown receipt or payment is 404; OpenBank unreachable is 503. The same pair again returns the saved match. |

A match is a **suggestion, not a reconciliation**: it changes no balance and marks nothing as paid.
Errors use `{ error: { code, message, request_id } }`.

## Data

Receipts are fixed synthetic data in `src/lib/receipts.ts`. The taxi and supermarket receipts are the two card payments OpenBank seeds for the demo payer; the trattoria was paid in cash and is there for the per-item split. Suggested matches live in Postgres, in the `receipts`
schema (`src/db/schema.ts`, migrations in `drizzle/`), keyed by the `openreceipts_demo` cookie that `src/proxy.ts`
sets, and are dropped after a day. Without `DATABASE_URL` it uses an embedded PGlite database in `.data/`.

## Agent network

OpenReceipts publishes the `openreceipts` network: `openreceipts_assistant` reads receipts and delegates matches to
`openreceipts_matcher`. Its bridge (`public/bridge/bridge-actions.js`) shares, only with the origins in `CALLERS`:

| Action | Effect | Where it runs |
| --- | --- | --- |
| `get_demo_receipt` | read | Hidden frame on OpenReceipts' origin |
| `propose_match` | irreversible | OpenReceipts' own window, where the visitor sees the receipt next to the bank movement and saves or cancels |

Source of truth: `agents/openreceipts.hocon`. `public/runtime/` is the official runtime, unchanged. Never edit the
generated files; rebuild them:

```bash
pnpm agents:fetch
pnpm --filter @splitflow/openreceipts agents:build
pnpm --filter @splitflow/openreceipts agents:check
```

## Try it locally

```bash
pnpm dev:openreceipts    # then open http://127.0.0.1:3002
node .agentic-web/conformance/check_site.mjs http://127.0.0.1:3002/ --local-site
```
