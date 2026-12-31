# Architecture

Status: proposed, pending confirmation by the three team members (see [ROADMAP.md](ROADMAP.md#decisions-and-status)).

## Overview

```text
Browser (SplitFlow page)
 ├─ official runtime ── runs SplitFlow network, and Tessel Bank network after consent
 ├─ Tessel Bank bridge  ── hidden iframe for reads, Tessel Bank window for payments
 └─ model router     ── visitor key (BYOK) straight to its provider, or the scripted demo without one

Vercel (Node.js)
 ├─ SplitFlow API ── sessions, expenses, plans, intents, reconciliation
 └─ Tessel Bank API  ── bank session, intent check, ledger, transfers
      ↕ S2S (authenticated, no browser, no AI)

Neon PostgreSQL ── schemas `splitflow` and `bank`, separate DB users
```

SplitFlow and Tessel Bank are deployed on **separate origins**, so the runtime shows the consent card between them.

## Stack

| Layer | Choice |
| --- | --- |
| Monorepo | pnpm workspaces |
| Frontend | Next.js App Router, React, TypeScript, Tailwind, Schibsted Grotesk (font, self-hosted by `next/font`), Lucide (icons) |
| Backend | Next.js Route Handlers on Node.js, Zod, controller → service → repository |
| Data | PostgreSQL on Neon, Drizzle ORM |
| Agents | Official runtime and `agentify-website` skill; `.hocon` → `build_network.mjs` |
| Model | Any OpenAI-compatible router: visitor key (BYOK), or the keyless scripted demo (`src/lib/demo-model.ts`); Ollama for local dev only |
| Quality | Vitest, Playwright, GitHub Actions, conformance check in CI |
| Hosting | Vercel, HTTPS |

No microservices and no Redis in P0.

## Monorepo

```text
apps/
  splitflow/
    src/app/                 # pages and src/app/api/v1 route handlers
    agents/splitflow.hocon   # source of the agent network
    public/                  # agent-manifest.json, splitflow.network.json, site-actions.js, runtime/
  openbank/
    src/app/
    agents/tesselbank.hocon
    public/                  # agent-manifest.json, tesselbank.network.json, site-actions.js, runtime/, bridge/
packages/
  domain/                    # cents, splits, balances, settlement plan (pure, tested)
e2e/                         # Playwright tests
tools/                       # official repo fetch, deploy origins, security headers
```

Add `packages/contracts` (shared Zod schemas) or `packages/ui` only when two apps actually share them. OpenReceipts
(`apps/openreceipts`) is P1.

## Agents

| Agent | Tools | AI contributes | Final word |
| --- | --- | --- | --- |
| SplitFlow front agent (`splitflow_assistant`) | `website_get_my_debts`, `website_get_group`, settlement planner, expenses agent, Tessel Bank network | Intent, delegation, explanation | Schemas and runtime |
| Expenses (`splitflow_expenses`) | `website_import_expense` | Pass on group id and the chosen transaction ids | Tessel Bank (S2S) for payer and amount, unique import key |
| Settlement planner (`splitflow_settlement_planner`) | `website_plan_payment` | Pass on the group id | Domain functions and API |
| Tessel Bank front agent (`tesselbank_assistant`, on its site) | `website_get_payable_amount`, `website_list_transactions`, `website_authorize_transfer` | Map the request to bank actions, pass on the intent id | Bank API, bank window and ledger |

SplitFlow's network has a front agent and specialists (spec §6): the front agent talks to the visitor and delegates each `irreversible`
action to a specialist that sees only the request text and gets no private context (`sly_data` is denied by default).
Tessel Bank's network is one agent, so a payment needs fewer model calls and fits in the 90 seconds with a slow model.
Imports: Tessel Bank's front agent lists card payments through the bridge (read); the expenses agent imports the ones the
visitor picks, by id only. SplitFlow's server reads payer, description and amount from Tessel Bank (S2S).

Action effects: reads are `read`; anything that writes or moves money is `irreversible`.

`/agent-activity` shows each visitor's timeline: tool calls and consent reported by `public/site.js` from the
runtime's trace (names and outcomes only), plus what the server sees itself: the saved intent, Tessel Bank's S2S
intent check and reconciliation. No chat text, model output or keys are stored.

Runtime limits per visitor message: 4 partner calls (1 per network), 24 agent calls, 90 seconds, nesting depth 5.
`public/payment-guard.js` stops that clock while the visitor is in the bank's window, as the runtime does for its cards.
A bridge write has 3 minutes from the call. Partners receive only the request text.

### SplitFlow manifest (sketch)

```json
{
  "networks": [{ "name": "splitflow", "front_man": "orchestrator", "hocon": "./splitflow.network.json" }],
  "llm_router": { "base_url": "https://api.otari.ai/api/v1", "byok_router": "https://api.otari.ai/api/v1" },
  "allowed_peers": ["https://<openbank-origin>"],
  "peer_policy": { "mode": "closed" },
  "actions": {
    "module": "./site-actions.js",
    "bridge": "./bridge/action-bridge.html",
    "agentTools": ["get_group", "create_settlement_plan", "import_expense"]
  }
}
```

Field names must match the official template at the pinned revision.

## API (`/api/v1`)

| Site | Method and route | In → out | Caller |
| --- | --- | --- | --- |
| SplitFlow | `POST /demo-sessions` | → session, scenario_id | UI |
| SplitFlow | `GET /groups/:id` | → group, expenses, balances, version | UI, `website_get_group` |
| SplitFlow | `POST /groups/:id/expenses` | amount_cents, payer_id, shares → expense | UI, confirmed action |
| SplitFlow | `PUT`, `DELETE /groups/:id/expenses/:expenseId` | same as adding → group | UI |
| SplitFlow | `POST /groups` | name, member_ids → group | UI |
| SplitFlow | `POST /imports` | bank_tx_id, group_id → imported / duplicate | UI, confirmed action |
| SplitFlow | `POST /settlement-plans` | group_id, payable_cents, reserve_cents → plan + intent | Proposal action (no money moves) |
| SplitFlow | `POST /settlements/:intentId/reconcile` | → paid / unknown | UI after the bank |
| SplitFlow | `POST /settlements/reconcile` | → groups whose earlier payments were just settled | Page load, debt changes, confirmed plan |
| SplitFlow | `GET /internal/intents/:id` | → immutable intent | Tessel Bank, S2S |
| SplitFlow | `GET /agent-activity` | → the visitor's events | Group page's agent log, `/agent-activity` |
| SplitFlow | `POST /agent-activity` | events: tool name + outcome, or consent decision → 204 | Page, at the end of each agent turn |
| Tessel Bank | `GET /demo/snapshots/:scenarioId` | → balance_cents, snapshot_id, expires_at | Tessel Bank's own page |
| Tessel Bank | `GET /demo/payable` | amount_cents, reserve_cents → payable_cents | Bridge read |
| Tessel Bank | `POST /demo/trap` | → back to SplitFlow | "Try to trick the agent" form |
| Tessel Bank | `GET /accounts/:id/transactions` | → card payments, newest first | Bank UI, bridge read |
| Tessel Bank | `GET /internal/transactions/:id` | → member id, description, amount | SplitFlow, S2S |
| Tessel Bank | `POST /transfers` | intent_id, `Idempotency-Key` → transfer | Bank page and window (own session, same origin only) |
| Tessel Bank | `GET /internal/transfers/by-intent/:id` | → status and detail | SplitFlow, S2S |

Errors: `{ "error": { "code", "message", "request_id" } }` with 400 schema, 401/403 session or permission, 404
not yours, 409 version or idempotency, 422 rule broken, 429 rate limit, 503 unavailable.

## Loading

- `/`, `/dashboard`, `/agent-activity` and each demo group's page are static. Their data comes from the API into one
  store (`src/lib/store.tsx`), so moving between pages asks the server for nothing.
- The layout preloads `GET /groups` and the runtime's modules (`tools/runtime-modules.ts`). Browsers keep the runtime
  for 10 minutes, so after upgrading it a returning visitor may run the old one for that long.
- A group is read in one query, and a new session is seeded with one insert per table.

## Data model

| Table | Key fields | Invariants |
| --- | --- | --- |
| `splitflow.users`, `demo_sessions` | id, scenario_id, expires_at | Isolated session that expires |
| `splitflow.groups`, `group_members` | version; PK(group_id, user_id) | Only members act; optimistic versioning |
| `splitflow.expenses`, `expense_shares` | amount_cents | Shares sum to amount |
| `splitflow.bank_imports` | PK(session_id, provider, external_tx_id), UNIQUE(expense_id) | A bank transaction becomes one expense per session |
| `splitflow.settlement_plans`, `payment_intents` | intent_id, group_version, snapshot_ref, reserve_cents, expires_at | Immutable; one active intent per debt |
| `splitflow.settlements`, `audit_events` | UNIQUE(intent_id), UNIQUE(provider, transfer_ref) | Payment applied once; audit without secrets |
| `bank.card_transactions` | account_id, amount_cents, booked_at | Synthetic history, already in the balance |
| `bank.accounts`, `snapshots` | balance_cents, version, scenario_id | Balance ≥ 0 |
| `bank.transfers`, `ledger_entries` | UNIQUE(intent_ref), UNIQUE(actor, idempotency_key) | Entries per transfer sum to zero |

Cross-schema references use external IDs, not foreign keys. Rules in [DOMAIN.md](DOMAIN.md).

## Plan B

If the bridge write does not work as expected: the chat links to Tessel Bank's confirmation page and reconciliation
works the same; the bridge read stays.
