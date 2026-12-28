# Domain rules

All logic here lives in `packages/domain` as pure TypeScript functions with unit tests. The AI never computes,
estimates or rounds any of these values.

## Money

- Integer cents (`BIGINT` in the database, `number` safe-integer in TypeScript) plus an ISO 4217 currency.
- P0 supports only EUR.
- Never use floating point for amounts. Percentages are converted to cents once, at the boundary.

## Splitting an expense

- A split is exact by amount (cents per member) or by percentage (basis points summing to 10000).
- The sum of shares always equals the expense amount.
- Leftover cents from percentage or equal splits are assigned deterministically: one cent each to members in a stable
  order (member id ascending) until none remain.

## Balances

- `net(member) = paid(member) - owed(member)` over all expenses in the group. The sum of nets is zero.
- Positive net: is owed money. Negative net: owes money.

## Settlement plan

```text
payment_cents = min(debt_cents, max(0, balance_cents - reserve_cents))
remaining_cents = debt_cents - payment_cents
```

Tessel Bank works out the part that needs the balance and tells SplitFlow only the result, never the balance. It first
rounds the balance down to a whole €10: SplitFlow knows the reserve, so an exact answer would give the balance away.
SplitFlow then pays the smaller of that answer and the debt.

Rome demo: debt 12000, balance 8000, reserve 3000 → payment 5000, remaining 7000, balance after 3000.

A plan is computed against a group version and the bank's answer. It produces an immutable **payment intent**
(amount, payer, payee, currency, expiry 5 minutes). One active intent per debt in P0. That answer never authorizes a
payment: the bank re-checks the live balance and reserve when the user confirms.

If the group changes after the plan (an expense, an import or another payment) or the payer plans again in that group,
the intent is outdated. SplitFlow reports it when the bank verifies the intent, and the bank refuses to pay it.

## Payment states

```text
proposed → authorized → posted → reconciled
             ↘ rejected   ↘ expired     ↘ unknown
```

- `unknown`: the bank may have paid but SplitFlow did not hear back. Stay `unknown` and query the bank by intent.
  Never retry a write blindly.
- A debt is marked paid only after SplitFlow verifies the transfer with the bank (S2S).
- The page can forget a plan the bank already paid, for example after a reload. So SplitFlow asks the bank about every
  unsettled intent when the page loads, when the debts change and before a new plan. It plans nothing if the bank does
  not answer.

## Ledger and idempotency (Tessel Bank)

- Each transfer writes two ledger entries that sum to zero, in the same transaction as the transfer.
- Balance never goes below zero.
- `UNIQUE(intent_ref)`: one transfer per intent.
- `UNIQUE(actor, idempotency_key)`: the same key returns the same transfer; the same key with a different amount is
  rejected with 409.

## Importing transactions

`splitflow.bank_imports` keys each import by `(session_id, provider, external_tx_id)`: importing the same bank
transaction twice, into any group of the demo session, returns `duplicate`, not a second expense. The demo session
plays the scenario's role. The payer, description and amount come from Tessel Bank's server; the expense is split
equally between the group's members with `splitEqually`. A refused import uses nothing up.
