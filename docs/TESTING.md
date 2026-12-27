# Testing

## Layers

| Layer | Tool | What |
| --- | --- | --- |
| Domain | Vitest | `packages/domain`: splits, remainders, balances, settlement plan |
| API | Vitest | Route handlers against a test database: idempotency, versions, errors |
| E2E | Playwright | Both sites on separate origins: demo flow, consent, bank window |
| Conformance | `check_site.mjs` | Both local sites in CI (blocking); by hand on each public URL |

## Required cases

- **Happy path:** debt 12000, balance 8000, reserve 3000 → paid 5000, pending 7000, balance 3000.
- **Rejections:** declining consent → no request to OpenBank; cancelling in the bank → no transfer, no entries.
- **Idempotency:** same key → one transfer; same key with another amount → 409.
- **Concurrency:** two confirmations at once never leave a negative balance; expired plans are rejected.
- **Partial failure:** a cut after commit → `unknown` until queried; never a double payment.
- **Imports:** the same bank transaction twice → `duplicate`.
- **Model:** tool calls have valid arguments; injected receipt text is ignored; amounts in replies match the API.
- **UI:** keyboard, loading and error states, mobile.

## E2E

`e2e/` runs [DEMO_SCRIPT.md](DEMO_SCRIPT.md) in Chrome against production builds of both sites, then `check_site.mjs` on
each one. It needs Google Chrome and no AI key: `e2e/scripted-model.ts` answers the model requests.

```sh
pnpm agents:fetch
pnpm build
pnpm e2e
pnpm e2e --trace on   # to debug a failure
```

It uses sites already running on ports 3000 and 3001, or starts them itself.

## Agent evals

`apps/splitflow/src/lib/agent-evals.test.ts` runs the published SplitFlow network (instructions, tools and official
runtime) against a fixed page and bank, and checks which tools it calls, with which arguments, and that every amount in
a reply comes from a tool result. `pnpm test` runs it on the scripted demo model, which checks the wiring but not how a
real model follows the instructions. Run it with a key after changing an instruction or a tool description:

```sh
AGENT_EVAL_KEY=... pnpm --filter @splitflow/splitflow test agent-evals
```

`AGENT_EVAL_MODEL` and `AGENT_EVAL_ROUTER` replace the model and router the site publishes.

## Conformance

From the root of the official repo:

```sh
node conformance/check_site.mjs https://<splitflow-origin>/
node conformance/check_site.mjs http://localhost:3000/ --local-site
node skills/agentify-website/scripts/check_partner.mjs https://<openbank-origin>/agents/openbank --origin https://<splitflow-origin>
```

`--files-only` is not a pass. Without `CONFORMANCE_OTARI_API_KEY` the real-model request is skipped; say so when
reporting.
