# Product

## Problem

Shared-expense apps compute who owes whom, but paying is manual: open the bank, check the balance, transfer, come
back and mark it paid. The expense app and the bank know nothing about each other.

## Solution

Two independent agentic websites that publish their agent networks and call each other with the user's consent:

- **SplitFlow:** groups, members, expenses, splits, balances and settlements, with an AI agent.
- **Tessel Bank:** a simulated bank with fictitious money, accounts, transactions, ledger and transfers.

What agents add: SplitFlow's agent asks the user's bank what can be paid, without seeing the balance, plans a payment that
respects a minimum reserve, and hands off to the bank for confirmation. A plain site cannot do this without a custom
integration per bank; here any bank that publishes its agent fits the same pattern.

## Demo flow

Trip to Rome: Jorge paid EUR 360 (+120), Gonzalo EUR 240 (0), Mario EUR 120 (-120). Mario has EUR 80 in Tessel Bank and
wants to keep EUR 30.

1. **Mario asks** in the chat: "Settle the Rome trip without going below EUR 30". The official runtime sends it to
   SplitFlow's `front_man`; model calls go from the browser to the configured router.
2. **The agent reads the group** with `website_get_group` (`read`), which calls `GET /api/v1/groups/rome`.
3. **Consent:** the runtime shows the consent card (partner name, domain, first 140 characters of the request). If
   rejected, Tessel Bank is never contacted.
4. **What can be paid**, never the balance, read through Tessel Bank's hidden bridge iframe, on the bank's origin,
   restricted to SplitFlow.
5. **Plan:** `POST /api/v1/settlement-plans` computes in cents and stores an immutable payment intent (expires in
   5 minutes). The model only explains: EUR 50 now, EUR 70 pending, EUR 30 left.
6. **Authorize in the bank:** the shared write opens in Tessel Bank's own window (3 minutes to confirm). Tessel Bank verifies
   the intent with SplitFlow (S2S), checks balance and reserve, and posts transfer plus two ledger entries atomically.
7. **Verify and close:** SplitFlow asks the bank about the intent (S2S) and only then marks the debt reconciled.

A guided tour (`/groups/rome?tour=1`) leads judges through these steps one button at a time. They can skip it at any time.

A labelled persona switcher (Mario pays / Jorge receives) lets judges see both sides.

## Scope

**P0 (required, shown in the demo)**

- Groups, members, expenses; exact split by amount or percentage.
- Net balances and settlement plan with minimum reserve.
- Tessel Bank: fictitious accounts, transactions, ledger, idempotent transfers.
- What can be paid read through the bridge; payment confirmed in the bank window.
- Import bank transactions without duplicates.
- Agent activity view.
- One-click demo session over HTTPS, persona switcher, synthetic data labelled as such.

**P1 (if time allows):** OpenReceipts (receipt lines and per-item split), receipt-to-transaction matching, partial or
scheduled payment negotiation, cross-group netting.

**P2 (only if spare time):** receipt OCR, anomaly detection, balance forecast, multi-currency.

Nothing from P1 starts until P0 works deployed.

## Screens

| Site | Route | Purpose |
| --- | --- | --- |
| SplitFlow | `/` | Landing page: what SplitFlow does, how a payment works, and the assistant |
| SplitFlow | `/dashboard` | Groups and what you owe or are owed; create a group |
| SplitFlow | `/groups/[id]` | Expenses (add, edit, delete), balances, settle button |
| SplitFlow | `/assistant` | Chat with the agent |
| SplitFlow | `/agent-activity` | What the agents did, step by step |
| SplitFlow | `/settings/ai` | Visitor's router, model and key (BYOK) |
| Tessel Bank | `/accounts` | Fictitious accounts and balances |
| Tessel Bank | `/transactions` | Transaction history |
| Tessel Bank | `/transfers/confirm/[intentId]` | Payment confirmation window |

Requirements for every screen: loading and error states, keyboard access, mobile layout.
