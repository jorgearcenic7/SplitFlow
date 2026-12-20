# Testing

## Layers

| Layer | Tool | What |
| --- | --- | --- |
| Domain | Vitest | `packages/domain`: splits, remainders, balances, settlement plan |
| API | Vitest | Route handlers against a test database: idempotency, versions, errors |
| E2E | Playwright | Both sites on separate origins: demo flow, consent, bank window |
| Conformance | `check_site.mjs` | Public URL of each site, blocking in CI |

## Required cases

- **Happy path:** debt 12000, balance 8000, reserve 3000 → paid 5000, pending 7000, balance 3000.
- **Rejections:** declining consent → no request to OpenBank; cancelling in the bank → no transfer, no entries.
- **Idempotency:** same key → one transfer; same key with another amount → 409.
- **Concurrency:** two confirmations at once never leave a negative balance; expired plans are rejected.
- **Partial failure:** a cut after commit → `unknown` until queried; never a double payment.
- **Imports:** the same bank transaction twice → `duplicate`.
- **Model:** tool calls have valid arguments; injected receipt text is ignored; amounts in replies match the API.
- **UI:** keyboard, loading and error states, mobile.

## Conformance

From the root of the official repo:

```sh
node conformance/check_site.mjs https://<splitflow-origin>/
node conformance/check_site.mjs http://localhost:3000/ --local-site
node skills/agentify-website/scripts/check_partner.mjs https://<openbank-origin>/agents/openbank --origin https://<splitflow-origin>
```

`--files-only` is not a pass. Without `CONFORMANCE_OTARI_API_KEY` the real-model request is skipped; say so when
reporting.
