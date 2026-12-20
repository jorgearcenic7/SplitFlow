# Architecture

Status: proposed, pending confirmation by the three team members (see [ROADMAP.md](ROADMAP.md#decisions-and-status)).

## Overview

```text
Browser (SplitFlow page)
 ├─ official runtime ── runs SplitFlow network, and OpenBank network after consent
 ├─ OpenBank bridge  ── hidden iframe for reads, OpenBank window for payments
 └─ model router     ── default router or visitor key (BYOK), called directly from the browser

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
| Model | Any OpenAI-compatible router: visitor key (BYOK) or our limited default; Ollama for local dev only |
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
(`apps/openreceipts`) is P1.

## Agents

| Agent | Tools | AI contributes | Final word |
| --- | --- | --- | --- |
| Orchestrator (`front_man`) | expenses agent, settlement agent, OpenBank network | Intent, delegation, explanation | Schemas and runtime |
| Expenses | `website_list_transactions`, `website_import_expense` | Category, group, likely duplicates | UNIQUE constraint and user confirmation |
| Settlement | `website_get_group`, `website_create_settlement_plan` | Extract reserve and priorities | Domain functions and API |
| OpenBank (on its site) | `website_get_demo_balance`, `website_authorize_transfer` | Map the request to bank actions | Bank API, window and ledger |

Action effects: reads are `read`; anything that writes or moves money is `irreversible`.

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
| OpenBank | `GET /demo/snapshots/:scenarioId` | → balance_cents, snapshot_id, expires_at | Bridge read |
| OpenBank | `GET /accounts/:id/transactions` | → paginated transactions | Bank UI |
| OpenBank | `POST /transfers` | intent_id, confirm_nonce, `Idempotency-Key` → transfer | Bank window (own session, CSRF) |
| OpenBank | `GET /internal/transfers/by-intent/:id` | → status and detail | SplitFlow, S2S |

Errors: `{ "error": { "code", "message", "request_id" } }` with 400 schema, 401/403 session or permission, 404
not yours, 409 version or idempotency, 422 rule broken, 429 rate limit, 503 unavailable.

## Data model

| Table | Key fields | Invariants |
| --- | --- | --- |
| `splitflow.users`, `demo_sessions` | id, scenario_id, expires_at | Isolated session that expires |
| `splitflow.groups`, `group_members` | version; PK(group_id, user_id) | Only members act; optimistic versioning |
| `splitflow.expenses`, `expense_shares` | amount_cents; UNIQUE(scenario, provider, external_tx_id) | Shares sum to amount |
| `splitflow.settlement_plans`, `payment_intents` | intent_id, group_version, snapshot_ref, reserve_cents, expires_at | Immutable; one active intent per debt |
| `splitflow.settlements`, `audit_events` | UNIQUE(intent_id), UNIQUE(provider, transfer_ref) | Payment applied once; audit without secrets |
| `bank.accounts`, `snapshots` | balance_cents, version, scenario_id | Balance ≥ 0 |
| `bank.transfers`, `ledger_entries` | UNIQUE(intent_ref), UNIQUE(actor, idempotency_key) | Entries per transfer sum to zero |

Cross-schema references use external IDs, not foreign keys. Rules in [DOMAIN.md](DOMAIN.md).

## Plan B

If the bridge write does not work as expected: the chat links to OpenBank's confirmation page and reconciliation
works the same; the bridge read stays.
