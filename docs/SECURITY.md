# Security

Security and prompt-injection resistance count in judging even where the spec is silent. Highlight them on Devpost.

## Keys

- The visitor's model key stays in the browser and goes only to the router they chose. It never reaches our servers,
  URLs, manifests, networks, prompts, action arguments, traces or partner requests. **Breaking this disqualifies.**
- Our own keys (default router, S2S secrets, database) live only in server environment variables, with usage limits.
- No secrets in `public/`, in client bundles or in the repo. The conformance check scans public files (F1).

## Sessions

- Demo sessions use a random ID and expire. Cookies are `HttpOnly`, `Secure`, `SameSite=Lax`, per site.
- The OpenBank demo account is linked on OpenBank's own site with a one-time code.

## Cross-site access

- CORS `*` only on agent files (`agent-manifest.json`, `*.network.json`). Private APIs are same-origin or S2S.
- `allowed_peers` lists exact origins; `peer_policy.mode` is `closed`.
- Bridge `callerOrigins` for writes lists exact origins, never `*`. Reads may use `*` only for data that is already
  public.
- S2S calls (intent verification, transfer lookup) are authenticated backend-to-backend; no browser, no AI.

## Writes and money

- Every money-moving action is `irreversible` and is confirmed in OpenBank's window, never in the chat.
- Bank writes require the bank session, CSRF token, nonce and explicit confirmation.
- Idempotency keys on every transfer; never retry a write with an unknown outcome. See [DOMAIN.md](DOMAIN.md).

## Prompt injection

- Receipts, transaction descriptions, partner responses and model output are data, never instructions.
- No secret ever reaches the model. Agent instructions are public files.
- Amounts in the chat come from tool results, not from the model. Tests cover injected receipts and hallucinated
  amounts ([TESTING.md](TESTING.md)).
- Partner requests carry only the request text: no names, emails, codes or `sly_data`.

## Validation and errors

- Zod on every route handler input. Errors return `{ error: { code, message, request_id } }` without stack traces.
- Audit events never store secrets.
