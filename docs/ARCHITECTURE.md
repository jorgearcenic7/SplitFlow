# Architecture

Status: proposed, pending confirmation by the three team members (see [ROADMAP.md](ROADMAP.md#decisions-and-status)).

## Overview

```text
Browser (SplitFlow page)
 ├─ official runtime ── runs SplitFlow network, and OpenBank network after consent
 ├─ OpenBank bridge  ── hidden iframe for reads, OpenBank window for payments
 └─ model router     ── visitor key (BYOK) straight to its provider, or the scripted demo without one

Vercel (Node.js)
 ├─ SplitFlow API ── sessions, expenses, plans, intents, reconciliation
 └─ OpenBank API  ── bank session, intent check, ledger, transfers
      ↕ S2S (authenticated, no browser, no AI)

Neon PostgreSQL ── schemas `splitflow` and `bank`, separate DB users
```

SplitFlow and OpenBank are deployed on **separate origins**, so the runtime shows the consent card between them.

## Stack

| Layer | Choice |
| --- | --- |
| Monorepo | pnpm workspaces |
| Frontend | Next.js App Router, React, TypeScript, Tailwind |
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
    public/agents/           # agent-manifest.json, splitflow.network.json, site-actions.js, runtime/
  openbank/
    src/app/
    public/agents/           # agent-manifest.json, openbank.network.json, bridge/
packages/
  domain/                    # cents, splits, balances, settlement plan (pure, tested)
agents/
  splitflow.hocon
  openbank.hocon
```

Add `packages/contracts` (shared Zod schemas) or `packages/ui` only when two apps actually share them. OpenReceipts
(`apps/openreceipts`, P1) is a third site on its own origin: synthetic itemized receipts and suggested
receipt-to-bank-movement matches (see its [README](../apps/openreceipts/README.md)).

## Agents

| Agent | Tools | AI contributes | Final word |
| --- | --- | --- | --- |
| SplitFlow front agent (`splitflow_assistant`) | `website_get_my_debts`, settlement planner, expenses agent, OpenBank and OpenReceipts networks | Intent, delegation, explanation; who shared each receipt line | Schemas and runtime |
| Expenses (`splitflow_expenses`) | `website_import_expense`, `website_propose_receipt_split` | Pass on group id and the chosen transaction ids, or who shared each receipt line | OpenBank (S2S) for payer and amount, unique import key; receipt amounts from OpenReceipts, per-item split in `packages/domain`, reviewed by the visitor |
| Settlement planner (`splitflow_settlement_planner`) | `website_plan_payment`, `website_propose_schedule` | Pass on group id, balance and reserve, or the number of instalments and days between them | Domain functions and API; a schedule is a proposal on the page, never saved or accepted |
| OpenBank front agent (`openbank_assistant`, on its site) | `website_get_demo_balance`, `website_list_transactions`, payments agent | Map the request to bank actions | Bank API |
| OpenBank payments (`openbank_payments`) | `website_authorize_transfer` | Pass on the intent id | Bank window and ledger |
| OpenReceipts front agent (`openreceipts_assistant`, P1) | `website_get_demo_receipt`, matcher | Read line descriptions | Receipt data in cents |
| OpenReceipts matcher (`openreceipts_matcher`, P1) | `website_propose_match` | Pass on receipt id and card payment id | OpenBank (S2S) for the payment; code decides confidence; OpenReceipts window |

Each site's network has a front agent and specialists (spec §6): the front agent talks to the visitor and delegates the `irreversible`
action to a specialist that sees only the request text and gets no private context (`sly_data` is denied by default).
Imports: OpenBank's front agent lists card payments through the bridge (read); the expenses agent imports the ones the
visitor picks, by id only. SplitFlow's server reads payer, description and amount from OpenBank (S2S).

Action effects: reads are `read`; anything that saves data or moves money is `irreversible`. `write` only shows a draft on
the page, which the visitor reviews before anything is saved.

`/agent-activity` shows each visitor's timeline: tool calls and consent reported by `public/site.js` from the
runtime's trace (names and outcomes only), plus what the server sees itself: the saved intent, OpenBank's S2S
intent check and reconciliation. No chat text, model output or keys are stored.

Runtime limits per visitor message: 4 partner calls (1 per network), 24 agent calls, 90 seconds, nesting depth 5.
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
| SplitFlow | `POST /imports` | bank_tx_id, group_id → imported / duplicate | UI, confirmed action |
| SplitFlow | `POST /settlement-plans` | group_id, reserve_cents, snapshot_id → plan + intent | Proposal action (no money moves) |
| SplitFlow | `POST /settlements/:intentId/reconcile` | → paid / unknown | UI after the bank |
| SplitFlow | `GET /internal/intents/:id` | → immutable intent | OpenBank, S2S |
| SplitFlow | `POST /agent-activity` | events: tool name + outcome, or consent decision → 204 | Page, at the end of each agent turn |
| OpenBank | `GET /demo/snapshots/:scenarioId` | → balance_cents, snapshot_id, expires_at | Bridge read |
| OpenBank | `GET /accounts/:id/transactions` | → card payments, newest first | Bank UI, bridge read |
| OpenBank | `GET /internal/transactions/:id` | → member id, description, amount | SplitFlow, S2S |
| OpenBank | `POST /transfers` | intent_id, `Idempotency-Key` → transfer | Bank page and window (own session, same origin only) |
| OpenBank | `GET /internal/transfers/by-intent/:id` | → status and detail | SplitFlow, S2S |
| OpenReceipts | `GET /demo/receipts/:id` | → receipt lines in cents | Bridge read, SplitFlow page |
| OpenReceipts | `POST /matches` | receipt_id, bank_tx_ref → suggested match | OpenReceipts window |

Errors: `{ "error": { "code", "message", "request_id" } }` with 400 schema, 401/403 session or permission, 404
not yours, 409 version or idempotency, 422 rule broken, 429 rate limit, 503 unavailable.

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
| `receipts.matches` | receipt_id, bank_tx_ref, confidence; UNIQUE(session, receipt, ref) | A suggested match is not a reconciliation |

Cross-schema references use external IDs, not foreign keys. Rules in [DOMAIN.md](DOMAIN.md).

## Plan B

If the bridge write does not work as expected: the chat links to OpenBank's confirmation page and reconciliation
works the same; the bridge read stays.
