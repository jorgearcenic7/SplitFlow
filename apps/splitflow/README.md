# SplitFlow

Shared expenses for groups. **All people, groups and money are synthetic.** Amounts are integer cents,
stored in Postgres. The persona and the current plan live in the page.

## API (`/api/v1`)

| Method and path | What it does |
| --- | --- |
| `GET /groups` | Groups with members and expenses. |
| `POST /groups` | Same-origin only. `name`, `member_ids`. Creates an empty group with at least two of the demo's three people. |
| `POST /groups/:id/expenses` | Same-origin only. `description`, `date` (today by default), `payer_id`, `amount_cents`, `shares` (`member_id`, `cents`). Refuses with 422 unless the payer and shares are members and the shares add up to the amount. |
| `PUT`, `DELETE /groups/:id/expenses/:expenseId` | Same-origin only, for the page: the agent cannot edit expenses. An imported expense keeps the payer and amount Tessel Bank gave; deleting it lets the payment be imported again. |
| `POST /settlement-plans` | Same-origin only. `group_id`, `payer_id`, `payable_cents`, `reserve_cents`. Pays the smaller of the debt and what Tessel Bank says can be paid, and saves an immutable payment intent that expires in 5 minutes. Moves no money. |
| `GET /internal/intents/:id` | S2S only (`Authorization: Bearer $S2S_SECRET`): the intent Tessel Bank verifies before it pays. |

Errors use `{ error: { code, message, request_id } }`.

## Data

Postgres through Drizzle ORM, in its own `splitflow` schema (`src/db/schema.ts`, migrations in `drizzle/`). With
`DATABASE_URL` set (Neon on Vercel) it uses `@neondatabase/serverless`; without it, an embedded PGlite database in
`.data/` that migrates itself, so local development needs no setup. Environment variables are listed in
`.env.example`.

```bash
pnpm --filter @splitflow/splitflow db:generate   # after changing src/db/schema.ts
DATABASE_URL=... pnpm --filter @splitflow/splitflow db:migrate   # apply migrations to Neon
```

Each visitor gets their own copy of the synthetic demo groups and expenses, keyed by the `splitflow_demo` cookie that `src/proxy.ts`
sets. It is created on the visitor's first request and deleted after a day. Clear the cookie to start over.

## Agent network

SplitFlow publishes the `splitflow` network (`public/agent-manifest.json`). Its assistant runs in the
visitor's browser on the visitor's own key, which goes straight to their provider and never to our server.
Without a key it runs on the scripted demo model (`src/lib/demo-model.ts`), which the page labels as such.

| Tool | Effect | What it does |
| --- | --- | --- |
| `website_get_my_debts` | read | What the current persona owes or is owed per group, and the saved payment plan with whether it expired. |
| `website_get_group` | read | One group's expenses, shares, payments and positions, so the assistant can explain a debt. |
| `website_import_expense` | irreversible | Expenses agent. Calls `POST /imports` with a group id and a Tessel Bank `tx_…` id. SplitFlow's server reads payer and amount from Tessel Bank (S2S) and splits equally; a second import of the same transaction returns `duplicate`. |
| `website_plan_payment` | irreversible | Calls `POST /settlement-plans`, which computes the payment and saves it as a payment intent. Takes only the group id: `public/payment-guard.js` reads the amount and the reserve from Tessel Bank's own answer in the same message. Moves no money, but writes, so the page asks first. |
| `tesselbank` (partner) | via Tessel Bank | Asks Tessel Bank's network how much of the debt can be paid, or for the card payments to import, then sends the plan's `bankRequest` ("Pay SplitFlow payment intent pi_…"). The visitor allows each call on a consent card, and confirms the payment in Tessel Bank's own window. |

The assistant never passes an amount to the bank: it sends only the intent id, and Tessel Bank reads the amount,
reserve and payee from SplitFlow's backend before it shows the window and again before it pays. A visitor message may call each partner once, so planning and
paying are two messages: **Pay with Tessel Bank** asks for the plan, and **Send to Tessel Bank** pays it. If the
model asks the bank for anything else first, `public/payment-guard.js` stops that request and tells it what to send.

Source of truth: `agents/splitflow.hocon`. `public/runtime/` is the official runtime, unchanged. Never edit
the generated files (`splitflow.network.json`, `agent-mcp.json`, `.well-known/`, `bridge/`):

```bash
pnpm agents:fetch
pnpm --filter @splitflow/splitflow agents:build
pnpm --filter @splitflow/splitflow agents:check
```

## Try it locally

SplitFlow must be `localhost` and Tessel Bank `127.0.0.1`, so they are different origins:

```bash
pnpm build && pnpm --filter @splitflow/openbank start   # http://127.0.0.1:3001
pnpm --filter @splitflow/splitflow start                # http://localhost:3000
node .agentic-web/conformance/check_site.mjs http://localhost:3000/ --local-site
```

On Linux as root, Chrome refuses to start; run the check as a normal user. Deployed builds swap these local
origins for the production ones from environment variables: see [docs/DEPLOY.md](../../docs/DEPLOY.md).
