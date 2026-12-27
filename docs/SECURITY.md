# Security

Security and prompt-injection resistance count in judging even where the spec is silent. Highlight them on Devpost.

## Keys

- The visitor's model key stays in the browser and goes only to the router they chose. It never reaches our servers,
  URLs, manifests, networks, prompts, action arguments, traces or partner requests. **Breaking this disqualifies.**
- Without a key, both sites use SplitFlow's scripted demo model (`llm_router.base_url`, marked `mock: true`). The
  runtime switches any saved key to `byok_router`, so a key never goes to the demo. The endpoint also refuses requests
  with an `Authorization` header, reads no cookies and stores nothing. `src/lib/visitor-key.test.ts` covers this.
- Our own keys (S2S secrets, database) live only in server environment variables, with usage limits.
- No secrets in `public/`, in client bundles or in the repo. The conformance check scans public files (F1).

## Sessions

- Each visitor gets their own demo session: a random ID in an `HttpOnly`, `Secure` cookie per site that expires after
  a day (`splitflow_demo`, `openbank_demo`, set by each app's `src/proxy.ts`). Sessions older than a day are deleted
  with all their rows.
- SplitFlow's cookie is `SameSite=Lax`. OpenBank's is `SameSite=None` so the bridge's hidden frame on SplitFlow reads
  the same accounts as OpenBank's window. Browsers that block third-party cookies give the frame a fresh session, so
  a balance read there can show the starting balance; payments still run in OpenBank's window, on its own session.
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
